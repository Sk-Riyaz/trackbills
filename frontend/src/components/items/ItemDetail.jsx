import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import itemService from '../../services/itemService.js';
import manufacturingService from '../../services/manufacturingService.js';
import transactionService from '../../services/transactionService';

// MUI Components
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import MuiButton from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Snackbar from '@mui/material/Snackbar';

// Icons
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import FactoryIcon from '@mui/icons-material/Factory';
import InventoryIcon from '@mui/icons-material/Inventory';
import DeleteIcon from '@mui/icons-material/Delete';

function ItemDetail() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [item, setItem] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showManufactureModal, setShowManufactureModal] = useState(false);
    const [showErrorModal, setShowErrorModal] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [itemTransactions, setItemTransactions] = useState([]);
    const [itemTransactionsLoading, setItemTransactionsLoading] = useState(true);
    const [itemStockLedgerEvents, setItemStockLedgerEvents] = useState([]);
    const [itemStockLedgerLoading, setItemStockLedgerLoading] = useState(true);
    const [deleteConfirmation, setDeleteConfirmation] = useState({
        open: false,
        productionOrderId: null,
        orderNumber: ''
    });
    const [manufactureQuantity, setManufactureQuantity] = useState(1);
    const [manufactureDate, setManufactureDate] = useState(new Date().toISOString().split('T')[0]);
    const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });

    useEffect(() => {
        fetchItem();
        if (id) {
            fetchItemTransactions(id);
            fetchItemStockLedgerEvents(id);
        }
    }, [id]);

    const fetchItemTransactions = async (itemId) => {
        try {
            setItemTransactionsLoading(true);
            const data = await transactionService.getTransactionsByItem(itemId, { ordering: '-transaction_date' });
            setItemTransactions(data.results || data);
        } catch (err) {
            console.error('Error fetching item transactions:', err);
        } finally {
            setItemTransactionsLoading(false);
        }
    };

    const fetchItemStockLedgerEvents = async (itemId) => {
        try {
            setItemStockLedgerLoading(true);
            const data = await transactionService.getStockLedgerEventsByItem(itemId, { ordering: '-date' });
            setItemStockLedgerEvents(data);
        } catch (err) {
            console.error('Error fetching item stock ledger events:', err);
        } finally {
            setItemStockLedgerLoading(false);
        }
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    const fetchItem = async () => {
        try {
            setLoading(true);
            const data = await itemService.getItem(id);
            setItem(data);
        } catch (err) {
            setError('Failed to load item details');
            console.error('Error fetching item:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = () => {
        navigate(`/items/${id}/edit`);
    };

    const handleManufacture = () => {
        setShowManufactureModal(true);
    };

    const handleCloseModal = () => {
        setShowManufactureModal(false);
    };

    const handleBack = () => {
        navigate('/items');
    };

    const handleManufactureSubmit = async (e) => {
        e.preventDefault();
        try {
            await manufacturingService.manufactureItem(item.id, manufactureQuantity, manufactureDate);
            setShowManufactureModal(false);
            setManufactureQuantity(manufactureQuantity);
            fetchItem();
            if (id) {
                fetchItemStockLedgerEvents(id);
            }
            setNotification({ open: true, message: 'Item manufactured successfully!', severity: 'success' });
        } catch (err) {
            console.error('Error manufacturing item:', err);
            setErrorMessage(err.response?.data?.detail || err.message);
            setShowErrorModal(true);
        }
    };

    const handleDeleteProductionOrder = (productionOrderId, orderNumber) => {
        setDeleteConfirmation({
            open: true,
            productionOrderId,
            orderNumber
        });
    };

    const confirmDeleteProductionOrder = async (e) => {
        e.preventDefault();
        const { productionOrderId } = deleteConfirmation;
        try {
            await manufacturingService.deleteProductionOrder(productionOrderId);
            setDeleteConfirmation({ open: false, productionOrderId: null, orderNumber: '' });
            setNotification({ open: true, message: 'Production order deleted successfully!', severity: 'success' });
            fetchItem(); // Refresh item data
            if (id) {
                fetchItemStockLedgerEvents(id); // Refresh stock ledger
            }
        } catch (err) {
            console.error('Error deleting production order:', err);
            setNotification({ open: true, message: err.response?.data?.detail || 'Failed to delete production order', severity: 'error' });
            setDeleteConfirmation({ ...deleteConfirmation, open: false });
        }
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh', flexDirection: 'column', gap: 2 }}>
                <CircularProgress size={60} />
                <Typography variant="h6">Loading item details...</Typography>
            </Box>
        );
    }

    if (error || !item) {
        return (
            <Box sx={{ p: 3 }}>
                <Alert severity="error" sx={{ mb: 2 }}>
                    <strong>Error:</strong> {error || 'Item not found'}
                </Alert>
                <MuiButton onClick={handleBack} variant="contained" color="secondary" startIcon={<ArrowBackIcon />}>
                    Back to Items
                </MuiButton>
            </Box>
        );
    }

    const getTypeChipColor = (type) => {
        const typeUpper = type?.toUpperCase();
        if (typeUpper === 'PURCHASE') return 'success';
        if (typeUpper === 'SALE') return 'primary';
        if (typeUpper === 'MFG_IN') return 'info';
        if (typeUpper === 'MFG_OUT') return 'warning';
        return 'default';
    };

    return (
        <Box sx={{ p: 3 }}>
            {/* Header */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Box>
                    <Typography variant="h4" component="h1" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <InventoryIcon fontSize="large" /> {item.name}
                    </Typography>
                    {item.code && (
                        <Typography variant="subtitle1" color="text.secondary">
                            Code: {item.code}
                        </Typography>
                    )}
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    {item.is_manufacturing && (
                        <MuiButton
                            onClick={handleManufacture}
                            variant="contained"
                            color="success"
                            startIcon={<FactoryIcon />}
                        >
                            Manufacture Item
                        </MuiButton>
                    )}
                    <MuiButton onClick={handleEdit} variant="contained" color="primary" startIcon={<EditIcon />}>
                        Edit
                    </MuiButton>
                    <MuiButton onClick={handleBack} variant="outlined" color="secondary" startIcon={<ArrowBackIcon />}>
                        Back
                    </MuiButton>
                </Box>
            </Box>

            <Grid container spacing={3}>
                {/* Basic Information */}
                <Grid item xs={12}>
                    <Paper elevation={2} sx={{ p: 3 }}>
                        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            📋 Basic Information
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                        <Grid container spacing={2}>
                            <Grid item xs={12} sm={6} md={3}>
                                <Typography variant="subtitle2" color="text.secondary">Item Name</Typography>
                                <Typography variant="body1">{item.name}</Typography>
                            </Grid>
                            {item.code && (
                                <Grid item xs={12} sm={6} md={3}>
                                    <Typography variant="subtitle2" color="text.secondary">Item Code</Typography>
                                    <Typography variant="body1">{item.code}</Typography>
                                </Grid>
                            )}
                            <Grid item xs={12} sm={6} md={3}>
                                <Typography variant="subtitle2" color="text.secondary">Unit of Measure</Typography>
                                <Typography variant="body1">
                                    {item.unit ? (typeof item.unit === 'object' ? item.unit.name : item.unit) : '—'}
                                </Typography>
                            </Grid>
                            {item.categories && item.categories.length > 0 && (
                                <Grid item xs={12} sm={6} md={3}>
                                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>Categories</Typography>
                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                        {item.categories.map((cat, idx) => (
                                            <Chip
                                                key={idx}
                                                label={typeof cat === 'object' ? cat.name : cat}
                                                size="small"
                                                color="primary"
                                                variant="outlined"
                                            />
                                        ))}
                                    </Box>
                                </Grid>
                            )}
                            {item.description && (
                                <Grid item xs={12}>
                                    <Typography variant="subtitle2" color="text.secondary">Description</Typography>
                                    <Typography variant="body1">{item.description}</Typography>
                                </Grid>
                            )}
                        </Grid>
                    </Paper>
                </Grid>

                {/* Pricing Information */}
                <Grid item xs={12} md={6}>
                    <Paper elevation={2} sx={{ p: 3 }}>
                        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            💰 Pricing
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                        <Grid container spacing={2}>
                            <Grid item xs={6}>
                                <Typography variant="subtitle2" color="text.secondary">Purchase Price</Typography>
                                <Typography variant="h6" color="success.main">₹{parseFloat(item.purchase_price || 0).toFixed(2)}</Typography>
                            </Grid>
                            <Grid item xs={6}>
                                <Typography variant="subtitle2" color="text.secondary">Sale Price</Typography>
                                <Typography variant="h6" color="primary.main">₹{parseFloat(item.sale_price || 0).toFixed(2)}</Typography>
                            </Grid>
                            <Grid item xs={6}>
                                <Typography variant="subtitle2" color="text.secondary">Discount Percentage</Typography>
                                <Typography variant="body1">{parseFloat(item.sale_discount_percentage || 0).toFixed(2)}%</Typography>
                            </Grid>
                            <Grid item xs={6}>
                                <Typography variant="subtitle2" color="text.secondary">Discount Amount</Typography>
                                <Typography variant="body1">₹{parseFloat(item.sale_discount_amount || 0).toFixed(2)}</Typography>
                            </Grid>
                        </Grid>
                    </Paper>
                </Grid>

                {/* Stock Management */}
                <Grid item xs={12} md={6}>
                    <Paper elevation={2} sx={{ p: 3 }}>
                        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            📊 Stock Management
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                        <Grid container spacing={2}>
                            <Grid item xs={6}>
                                <Typography variant="subtitle2" color="text.secondary">Opening Stock</Typography>
                                <Typography variant="body1">{parseFloat(item.opening_stock || 0).toFixed(2)}</Typography>
                            </Grid>
                            <Grid item xs={6}>
                                <Typography variant="subtitle2" color="text.secondary">Current Stock</Typography>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Typography variant="h6" color={item.is_low_stock ? 'error.main' : 'text.primary'}>
                                        {parseFloat(item.current_stock || 0).toFixed(2)}
                                    </Typography>
                                    {item.is_low_stock && <Chip label="Low Stock" color="warning" size="small" />}
                                </Box>
                            </Grid>
                            <Grid item xs={6}>
                                <Typography variant="subtitle2" color="text.secondary">Min Stock Alert Level</Typography>
                                <Typography variant="body1">{parseFloat(item.min_stock_qty || 0).toFixed(2)}</Typography>
                            </Grid>
                            <Grid item xs={6}>
                                <Typography variant="subtitle2" color="text.secondary">Average Cost</Typography>
                                <Typography variant="body1">₹{parseFloat(item.average_cost || 0).toFixed(2)}</Typography>
                            </Grid>
                        </Grid>
                    </Paper>
                </Grid>

                {/* Options & Features */}
                <Grid item xs={12}>
                    <Paper elevation={2} sx={{ p: 3 }}>
                        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            ⚙️ Options
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                        <Grid container spacing={2}>
                            <Grid item xs={12} sm={6}>
                                <Typography variant="subtitle2" color="text.secondary" gutterBottom>Manufacturing Item</Typography>
                                <Chip
                                    label={item.is_manufacturing ? '✓ Yes' : '✗ No'}
                                    color={item.is_manufacturing ? 'success' : 'default'}
                                    size="small"
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <Typography variant="subtitle2" color="text.secondary" gutterBottom>Batch Tracking</Typography>
                                <Chip
                                    label={item.is_batch_tracking ? '✓ Yes' : '✗ No'}
                                    color={item.is_batch_tracking ? 'success' : 'default'}
                                    size="small"
                                />
                            </Grid>
                        </Grid>
                    </Paper>
                </Grid>

                {/* Recipe Section (Only for manufacturing items) */}
                {item.is_manufacturing && item.recipe && (
                    <Grid item xs={12}>
                        <Paper elevation={2} sx={{ p: 3 }}>
                            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                🥣 Manufacturing Recipe
                            </Typography>
                            <Divider sx={{ mb: 2 }} />
                            {item.recipe.ingredients && item.recipe.ingredients.length > 0 ? (
                                <TableContainer>
                                    <Table size="small">
                                        <TableHead>
                                            <TableRow>
                                                <TableCell>Ingredient</TableCell>
                                                <TableCell>Code</TableCell>
                                                <TableCell align="right">Quantity</TableCell>
                                                <TableCell>Unit</TableCell>
                                                <TableCell align="right">Purchase Cost</TableCell>
                                                <TableCell align="right">Total Cost</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {item.recipe.ingredients.map((ing, idx) => (
                                                <TableRow key={idx}>
                                                    <TableCell sx={{ fontWeight: 'bold' }}>{ing.raw_material_name}</TableCell>
                                                    <TableCell sx={{ color: 'text.secondary' }}>{ing.raw_material_code || '—'}</TableCell>
                                                    <TableCell align="right" sx={{ fontWeight: 'medium' }}>
                                                        {parseFloat(ing.quantity_needed).toFixed(3)}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Chip label={ing.raw_material_unit || 'Units'} size="small" variant="outlined" />
                                                    </TableCell>
                                                    <TableCell align="right">₹{parseFloat(ing.purchase_price || 0).toFixed(2)}</TableCell>
                                                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>
                                                        ₹{parseFloat(ing.total_cost || 0).toFixed(2)}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            ) : (
                                <Typography variant="body2" color="text.secondary">
                                    No ingredients defined for this recipe.
                                </Typography>
                            )}
                            {item.recipe.description && (
                                <Box sx={{ mt: 2, p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
                                    <Typography variant="subtitle2" gutterBottom>Recipe Notes</Typography>
                                    <Typography variant="body2">{item.recipe.description}</Typography>
                                </Box>
                            )}
                        </Paper>
                    </Grid>
                )}

                {/* Associated Transactions Section */}
                <Grid item xs={12}>
                    <Paper elevation={2} sx={{ p: 3 }}>
                        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            🔄 Associated Transactions & Stock Events
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                        {(itemTransactionsLoading || itemStockLedgerLoading) ? (
                            <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                                <CircularProgress />
                            </Box>
                        ) : (itemTransactions.length === 0 && itemStockLedgerEvents.length === 0) ? (
                            <Typography color="text.secondary">No transactions or stock events found for this item.</Typography>
                        ) : (
                            <TableContainer>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Date</TableCell>
                                            <TableCell>Type</TableCell>
                                            <TableCell>Ref. No.</TableCell>
                                            <TableCell>Party/Source</TableCell>
                                            <TableCell align="right">Quantity/Amount</TableCell>
                                            <TableCell>Notes</TableCell>
                                            <TableCell align="center">Actions</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {[...itemTransactions.map(t => ({
                                            id: `txn-${t.id}`,
                                            date: t.transaction_date,
                                            type: t.transaction_type,
                                            ref_no: t.transaction_number,
                                            party_source: t.party_name,
                                            quantity_amount: t.total_amount,
                                            notes: `${t.item_count} items`,
                                            link: `/transactions/${t.id}`,
                                            is_transaction: true,
                                            production_order_id: null,
                                        })),
                                        ...itemStockLedgerEvents.map(sle => ({
                                            id: `sle-${sle.id}`,
                                            date: sle.date,
                                            type: sle.transaction_type_display === 'Manufactured' ? 'MFG_IN' : sle.transaction_type_display === 'Consumption' ? 'MFG_OUT' : sle.transaction_type_display,
                                            ref_no: sle.production_order_number || '—',
                                            party_source: '—',
                                            quantity_amount: sle.quantity,
                                            notes: sle.notes,
                                            link: sle.production_order ? `/manufacturing/production-orders/${sle.production_order}` : null,
                                            is_transaction: false,
                                            production_order_id: sle.production_order,
                                            production_order_number: sle.production_order_number,
                                        }))]
                                            .sort((a, b) => new Date(b.date) - new Date(a.date))
                                            .map(event => (
                                                <TableRow
                                                    key={event.id}
                                                    hover
                                                    sx={{ cursor: event.link ? 'pointer' : 'default' }}
                                                    onClick={() => event.link && navigate(event.link)}
                                                >
                                                    <TableCell>{formatDate(event.date)}</TableCell>
                                                    <TableCell>
                                                        <Chip
                                                            label={event.type === 'MFG_IN' ? 'Manufacture In' : event.type === 'MFG_OUT' ? 'Manufacture Out' : event.type}
                                                            color={getTypeChipColor(event.type)}
                                                            size="small"
                                                        />
                                                    </TableCell>
                                                    <TableCell>{event.ref_no}</TableCell>
                                                    <TableCell>{event.party_source}</TableCell>
                                                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>
                                                        {event.type === 'MFG_IN' || event.type === 'MFG_OUT'
                                                            ? parseFloat(event.quantity_amount).toFixed(3)
                                                            : `₹${parseFloat(event.quantity_amount).toFixed(2)}`}
                                                    </TableCell>
                                                    <TableCell>{event.notes}</TableCell>
                                                    <TableCell align="center">
                                                        {(event.type === 'MFG_IN' || event.type === 'MFG_OUT') && event.production_order_id && (
                                                            <IconButton
                                                                size="small"
                                                                color="error"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleDeleteProductionOrder(event.production_order_id, event.production_order_number);
                                                                }}
                                                                title="Delete production order"
                                                            >
                                                                <DeleteIcon fontSize="small" />
                                                            </IconButton>
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        )}
                    </Paper>
                </Grid>
            </Grid>

            {/* Manufacture Item Modal */}
            <Dialog open={showManufactureModal} onClose={handleCloseModal} maxWidth="md" fullWidth>
                <DialogTitle>Manufacture {item.name}</DialogTitle>
                <form onSubmit={handleManufactureSubmit}>
                    <DialogContent dividers>
                        <TextField
                            fullWidth
                            label="Quantity to Manufacture"
                            type="number"
                            value={manufactureQuantity}
                            onChange={(e) => setManufactureQuantity(e.target.value)}
                            inputProps={{ min: "1" }}
                            required
                            variant="outlined"
                            margin="normal"
                        />
                        <TextField
                            fullWidth
                            label="Order Date"
                            type="date"
                            value={manufactureDate}
                            onChange={(e) => setManufactureDate(e.target.value)}
                            InputLabelProps={{ shrink: true }}
                            required
                            variant="outlined"
                            margin="normal"
                        />

                        {item.recipe && item.recipe.ingredients && item.recipe.ingredients.length > 0 && (
                            <Box sx={{ mt: 3 }}>
                                <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 600 }}>
                                    Required Ingredients (for {manufactureQuantity} unit{manufactureQuantity > 1 ? 's' : ''})
                                </Typography>
                                <TableContainer component={Paper} variant="outlined" sx={{ mt: 1 }}>
                                    <Table size="small">
                                        <TableHead>
                                            <TableRow>
                                                <TableCell>Ingredient</TableCell>
                                                <TableCell align="right">Qty Needed</TableCell>
                                                <TableCell align="right">Available</TableCell>
                                                <TableCell>Status</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {item.recipe.ingredients.map((ing, idx) => {
                                                const qtyNeeded = parseFloat(ing.quantity_needed) * parseFloat(manufactureQuantity);
                                                const available = parseFloat(ing.available_stock || 0);
                                                const sufficient = available >= qtyNeeded;

                                                return (
                                                    <TableRow key={idx}>
                                                        <TableCell>
                                                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                                                {ing.raw_material_name}
                                                            </Typography>
                                                            {ing.raw_material_code && (
                                                                <Typography variant="caption" color="text.secondary">
                                                                    {ing.raw_material_code}
                                                                </Typography>
                                                            )}
                                                        </TableCell>
                                                        <TableCell align="right">
                                                            <Typography variant="body2">
                                                                {qtyNeeded.toFixed(3)} {ing.raw_material_unit || 'units'}
                                                            </Typography>
                                                        </TableCell>
                                                        <TableCell align="right">
                                                            <Typography variant="body2" color={sufficient ? 'success.main' : 'error.main'}>
                                                                {available.toFixed(3)}
                                                            </Typography>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Chip
                                                                label={sufficient ? 'Available' : 'Insufficient'}
                                                                color={sufficient ? 'success' : 'error'}
                                                                size="small"
                                                            />
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </TableContainer>

                                <Alert severity="info" sx={{ mt: 2 }}>
                                    <Typography variant="body2">
                                        <strong>Note:</strong> For batch-tracked ingredients, the system will automatically consume from available batches using FIFO (First In, First Out) method.
                                    </Typography>
                                </Alert>
                            </Box>
                        )}
                    </DialogContent>
                    <DialogActions>
                        <MuiButton onClick={handleCloseModal} color="secondary">
                            Cancel
                        </MuiButton>
                        <MuiButton type="submit" variant="contained" color="primary">
                            Confirm Manufacture
                        </MuiButton>
                    </DialogActions>
                </form>
            </Dialog>

            {/* Error Modal */}
            <Dialog open={showErrorModal} onClose={() => setShowErrorModal(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Manufacturing Error</DialogTitle>
                <DialogContent dividers>
                    <Typography variant="body1">{errorMessage}</Typography>
                </DialogContent>
                <DialogActions>
                    <MuiButton onClick={() => setShowErrorModal(false)} variant="contained" color="primary">
                        OK
                    </MuiButton>
                </DialogActions>
            </Dialog>
            {/* Delete Confirmation Modal */}
            <Dialog open={deleteConfirmation.open} onClose={() => setDeleteConfirmation({ ...deleteConfirmation, open: false })}>
                <DialogTitle>Delete Manufacturing Event</DialogTitle>
                <DialogContent>
                    <Typography>
                        Are you sure you want to delete Production Order <strong>{deleteConfirmation.orderNumber}</strong>?
                    </Typography>
                    <Typography color="error" variant="body2" sx={{ mt: 1 }}>
                        ⚠️ This will reverse all stock changes (restore ingredients, remove finished product).
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <MuiButton onClick={() => setDeleteConfirmation({ ...deleteConfirmation, open: false })} color="primary">
                        Cancel
                    </MuiButton>
                    <MuiButton onClick={confirmDeleteProductionOrder} variant="contained" color="error">
                        Delete
                    </MuiButton>
                </DialogActions>
            </Dialog>

            {/* Notification Snackbar */}
            <Snackbar
                open={notification.open}
                autoHideDuration={6000}
                onClose={() => setNotification({ ...notification, open: false })}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert onClose={() => setNotification({ ...notification, open: false })} severity={notification.severity} sx={{ width: '100%' }}>
                    {notification.message}
                </Alert>
            </Snackbar>

        </Box>
    );
}

export default ItemDetail;