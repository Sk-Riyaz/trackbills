import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import transactionService from '../../services/transactionService';
import itemService from '../../services/itemService';
import partyService from '../../services/partyService';
import PropTypes from 'prop-types';
import Chip from '@mui/material/Chip';

// MUI Components
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import MuiButton from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Paper from '@mui/material/Paper';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Autocomplete from '@mui/material/Autocomplete';

// Icons
import CloseIcon from '@mui/icons-material/Close';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import InventoryIcon from '@mui/icons-material/Inventory';
import PaidIcon from '@mui/icons-material/Paid';
import ReceiptIcon from '@mui/icons-material/Receipt';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import DiscountIcon from '@mui/icons-material/Discount';

// Removed import './TransactionForm.css';

function TransactionForm() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const isEdit = !!id;

    const queryParams = new URLSearchParams(location.search);
    const typeFromQuery = queryParams.get('type')?.toUpperCase();
    const transactionType = typeFromQuery || 'SALE'; // Default to SALE if not specified

    const [formData, setFormData] = useState({
        party: null,
        transaction_type: transactionType,
        transaction_date: new Date().toISOString().split('T')[0],
        transaction_time: new Date().toTimeString().split(' ')[0].substring(0, 5), // HH:MM format
        shipping_charges: 0,
        txn_discount: 0,
        paid_amount: 0,
        notes: '',
        items: []
    });

    const [parties, setParties] = useState([]);
    const [allItems, setAllItems] = useState([]);
    const [itemBatches, setItemBatches] = useState({}); // Stores batches for selected items
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [submitError, setSubmitError] = useState('');
    const [activeBatchItemIndex, setActiveBatchItemIndex] = useState(null); // Which item is being "split"
    const [autofillPaid, setAutofillPaid] = useState(false); // Auto-fill paid amount from total

    const fetchBatchesForItem = async (itemId) => {
        if (!itemId) return;
        const key = itemId.toString();
        try {
            const data = await itemService.getItemBatches(itemId);
            const batches = Array.isArray(data) ? data : (data.results || data.batches || []);
            setItemBatches(prev => ({ ...prev, [key]: batches }));
        } catch (err) {
            console.error('Error fetching batches:', err);
        }
    };

    useEffect(() => {
        const loadInitialData = async () => {
            setLoading(true);
            try {
                const [partiesData, itemsData] = await Promise.all([
                    partyService.getParties(),
                    itemService.getItems()
                ]);
                const availableItems = itemsData.results || itemsData;
                setParties(partiesData.results || partiesData);
                setAllItems(availableItems);

                if (isEdit) {
                    const transaction = await transactionService.getTransaction(id);

                    const transactionDateTime = new Date(transaction.transaction_date);
                    const dateStr = transactionDateTime.toISOString().split('T')[0];
                    const timeStr = transactionDateTime.toTimeString().split(' ')[0].substring(0, 5);

                    // Find the party object from the parties array
                    const partyId = typeof transaction.party === 'object' ? transaction.party.id : transaction.party;
                    const partyObject = (partiesData.results || partiesData).find(p => p.id === partyId) || null;

                    const newData = {
                        party: partyObject,
                        transaction_type: transaction.transaction_type,
                        transaction_date: dateStr,
                        transaction_time: timeStr,
                        shipping_charges: transaction.shipping_charges || 0,
                        txn_discount: transaction.txn_discount || 0,
                        paid_amount: transaction.paid_amount || 0,
                        notes: transaction.notes || '',
                        items: transaction.items.map(item => ({
                            id: item.id,
                            item: item.item,
                            quantity: item.quantity,
                            rate: item.txn_item_price,
                            discount: item.txn_item_discount || 0,
                            amount: item.amount,
                            batch_number: item.batch_number || '',
                            batch_details: item.batch_details || []
                        }))
                    };
                    setFormData(newData);

                    newData.items.forEach(it => {
                        const itemDetail = availableItems.find(i => i.id === it.item);
                        if (itemDetail?.is_batch_tracking) {
                            fetchBatchesForItem(it.item);
                        }
                    });
                } else {
                    setFormData(prev => ({
                        ...prev,
                        items: prev.items.length === 0 ? [{ item: '', quantity: 1, rate: 0, discount: 0, amount: 0, batch_number: '', batch_details: [] }] : prev.items
                    }));
                }
            } catch (err) {
                console.error('Error loading data:', err);
                setSubmitError('Failed to load necessary data');
            } finally {
                setLoading(false);
            }
        };

        loadInitialData();
    }, [id, isEdit]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const addItemRow = () => {
        setFormData(prev => ({
            ...prev,
            items: [...prev.items, { item: '', quantity: 1, rate: 0, discount: 0, amount: 0, batch_number: '', batch_details: [] }]
        }));
    };

    const removeItemRow = (index) => {
        setFormData(prev => ({
            ...prev,
            items: prev.items.filter((_, i) => i !== index)
        }));
    };

    const handleItemChange = (index, field, value) => {
        setFormData(prev => {
            const newItems = [...prev.items];
            const updatedItem = { ...newItems[index], [field]: value };

            if (field === 'item' && value) {
                const selectedItem = allItems.find(i => i.id === parseInt(value));
                if (selectedItem) {
                    updatedItem.rate = prev.transaction_type === 'PURCHASE'
                        ? (selectedItem.purchase_price || 0)
                        : (selectedItem.sale_price || 0);

                    if (prev.transaction_type === 'SALE') {
                        updatedItem.discount = selectedItem.sale_discount_amount || 0;
                    }

                    if (selectedItem.is_batch_tracking) {
                        fetchBatchesForItem(value);
                    }

                    updatedItem.batch_number = '';
                    updatedItem.batch_details = [];
                }
            }

            const quantity = parseFloat(updatedItem.quantity || 0);
            const rate = parseFloat(updatedItem.rate || 0);
            const discount = parseFloat(updatedItem.discount || 0);
            updatedItem.amount = (quantity * rate) - discount;

            newItems[index] = updatedItem;
            return { ...prev, items: newItems };
        });
    };

    const totalAmount = useMemo(() => {
        const itemsTotal = formData.items.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
        return itemsTotal + parseFloat(formData.shipping_charges || 0) - parseFloat(formData.txn_discount || 0);
    }, [formData.items, formData.shipping_charges, formData.txn_discount]);

    useEffect(() => {
        if (autofillPaid) {
            setFormData(prev => ({ ...prev, paid_amount: totalAmount }));
        }
    }, [autofillPaid, totalAmount]);

    const validate = () => {
        const newErrors = {};
        if (!formData.party) newErrors.party = 'Please select a party';
        if (!formData.transaction_date) newErrors.transaction_date = 'Date is required';
        if (formData.items.length === 0) {
            setSubmitError('At least one item is required');
            return false;
        }

        const invalidItems = formData.items.some(item => !item.item || item.quantity <= 0);
        if (invalidItems) {
            setSubmitError('Please fill all item details correctly');
            return false;
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        setLoading(true);
        setSubmitError('');

        try {
            const dateTimeString = `${formData.transaction_date}T${formData.transaction_time}:00`;
            const transactionDateTime = new Date(dateTimeString);

            const payload = {
                ...formData,
                party: formData.party?.id || null,
                transaction_date: transactionDateTime.toISOString(),
                shipping_charges: parseFloat(formData.shipping_charges || 0),
                txn_discount: parseFloat(formData.txn_discount || 0),
                paid_amount: parseFloat(formData.paid_amount || 0),
                items: formData.items.map(item => ({
                    item: parseInt(item.item),
                    quantity: parseFloat(item.quantity),
                    txn_item_price: parseFloat(item.rate),
                    txn_item_discount: parseFloat(item.discount),
                    amount: parseFloat(item.amount),
                    batch_number: item.batch_number || undefined,
                    batch_details: item.batch_details?.length > 0 ? item.batch_details.map(d => ({
                        batch: parseInt(d.batch),
                        quantity: parseFloat(d.quantity)
                    })) : undefined
                }))
            };

            delete payload.transaction_time;

            if (isEdit) {
                await transactionService.updateTransaction(id, payload);
            } else {
                await transactionService.createTransaction(payload);
            }
            navigate('/transactions');
        } catch (err) {
            console.error('Error saving transaction:', err);
            const errorData = err.response?.data;
            if (errorData && typeof errorData === 'object') {
                setErrors(errorData);
                setSubmitError('Please correct the errors in the form');
            } else {
                setSubmitError(errorData?.detail || 'Failed to save transaction');
            }
        } finally {
            setLoading(false);
        }
    };

    if (loading && !formData.party && isEdit) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
                <CircularProgress />
                <Typography variant="h6" sx={{ ml: 2 }}>Loading transaction...</Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h4" component="h1">
                    {formData.transaction_type === 'PURCHASE' ? '📥 New Purchase' : '📤 New Sale'}
                    {isEdit ? ' (Edit)' : ''}
                </Typography>
                <IconButton onClick={() => navigate('/transactions')} color="secondary">
                    <CloseIcon />
                </IconButton>
            </Box>

            {submitError && <Alert severity="error" sx={{ mb: 2 }}>{submitError}</Alert>}

            <Paper component="form" onSubmit={handleSubmit} sx={{ p: 3 }}>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' }, gap: 3, mb: 3 }}>
                    <FormControl fullWidth error={!!errors.party}>
                        {/* <InputLabel id="party-select-label">Party / Contact *</InputLabel> */}
                        {/* <Select
                            labelId="party-select-label"
                            id="party"
                            name="party"
                            value={formData.party}
                            label="Party / Contact *"
                            onChange={handleChange}
                            required
                        >
                            <MenuItem value=""><em>Select a Party</em></MenuItem>
                            {parties.map(p => (
                                <MenuItem key={p.id} value={p.id}>{p.name} ({p.party_type})</MenuItem>
                            ))}
                        </Select> */}
                        {errors.party && <Typography color="error" variant="caption">{errors.party}</Typography>}


                        <Autocomplete
                            id="party"
                            name="party"
                            value={formData.party}
                            options={parties}
                            getOptionLabel={(option) => option?.name || ''}
                            isOptionEqualToValue={(option, value) => option?.id === value?.id}
                            onChange={(event, newValue) => {
                                setFormData(prev => ({ ...prev, party: newValue }));
                                if (errors.party) {
                                    setErrors(prev => ({ ...prev, party: '' }));
                                }
                            }}
                            renderInput={(params) => (
                                <TextField
                                    {...params}
                                    label="Select Party"
                                    required
                                    error={!!errors.party}
                                    helperText={errors.party}
                                    inputProps={{
                                        ...params.inputProps,
                                        'aria-label': 'select-party',
                                    }}
                                />
                            )}
                        />
                    </FormControl>

                    <TextField
                        fullWidth
                        label="Date *"
                        type="date"
                        name="transaction_date"
                        value={formData.transaction_date}
                        onChange={handleChange}
                        required
                        InputLabelProps={{ shrink: true }}
                    />

                    <TextField
                        fullWidth
                        label="Time *"
                        type="time"
                        name="transaction_time"
                        value={formData.transaction_time}
                        onChange={handleChange}
                        required
                        InputLabelProps={{ shrink: true }}
                    />

                    <TextField
                        fullWidth
                        label="Reference / Notes"
                        name="notes"
                        value={formData.notes}
                        onChange={handleChange}
                        placeholder="Optional notes or reference number"
                        sx={{ gridColumn: { xs: '1 / -1', sm: 'span 2' } }}
                    />
                </Box>

                <Typography variant="h6" gutterBottom sx={{ mt: 4, mb: 2 }}>Items</Typography>
                <TableContainer component={Paper} sx={{ mb: 3 }}>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell>Item</TableCell>
                                <TableCell>Batch</TableCell>
                                <TableCell sx={{ width: 100 }}>Quantity</TableCell>
                                <TableCell sx={{ width: 120 }}>Rate</TableCell>
                                <TableCell sx={{ width: 100 }}>Discount</TableCell>
                                <TableCell sx={{ width: 120 }}>Amount</TableCell>
                                <TableCell sx={{ width: 50 }}></TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {formData.items.map((item, index) => {
                                const selectedItem = allItems.find(i => i.id === parseInt(item.item));
                                const isBatchTracking = selectedItem?.is_batch_tracking;
                                const itemUnit = selectedItem?.unit?.short_name || '';

                                return (
                                    <TableRow key={index}>
                                        <TableCell>
                                            <FormControl fullWidth size="small">
                                                <Autocomplete
                                                    value={selectedItem || null}
                                                    options={allItems}
                                                    getOptionLabel={(option) => option?.name || ''}
                                                    isOptionEqualToValue={(option, value) => option?.id === value?.id}
                                                    onChange={(event, newValue) => {
                                                        const newId = newValue ? newValue.id : ''
                                                        handleItemChange(index, 'item', newId)
                                                    }}
                                                    sx={{ width: 300 }}
                                                    renderInput={(params) => (
                                                        <TextField
                                                            {...params}
                                                            label="Select Item"
                                                            required
                                                            size="small"
                                                            inputProps={{
                                                                ...params.inputProps,
                                                                'aria-label': `select-item-${index}`,
                                                            }}
                                                        />
                                                    )}
                                                />
                                                {/* <Select
                                            value={item.item}
                                            onChange={(e) => handleItemChange(index, 'item', e.target.value)}
                                                    displayEmpty
                                            required
                                        >
                                                    <MenuItem value=""><em>Select Item</em></MenuItem>
                                            {allItems.map(i => (
                                                        <MenuItem key={i.id} value={i.id}>{i.name}</MenuItem>
                                                    ))}
                                                </Select> */}
                                            </FormControl>
                                        </TableCell>
                                        <TableCell>
                                            {isBatchTracking ? (
                                                <MuiButton
                                                    variant="outlined"
                                                    size="small"
                                                    onClick={() => setActiveBatchItemIndex(index)}
                                                    sx={{ textTransform: 'none' }}
                                                    startIcon={<InventoryIcon />}
                                                >
                                                    {item.batch_details?.length > 0
                                                        ? `Split (${item.batch_details.length})`
                                                        : (item.batch_number ? `${item.batch_number}` : 'Select Batch')}
                                                </MuiButton>
                                            ) : (
                                                <Typography variant="body2" color="text.secondary">-</Typography>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <TextField
                                                fullWidth
                                                size="small"
                                                type="number"
                                                value={item.quantity}
                                                onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                                                required
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <TextField
                                                fullWidth
                                                size="small"
                                                type="number"
                                                value={item.rate}
                                                onChange={(e) => handleItemChange(index, 'rate', e.target.value)}
                                                InputProps={{
                                                    startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                                                }}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <TextField
                                                fullWidth
                                                size="small"
                                                type="number"
                                                value={item.discount}
                                                onChange={(e) => handleItemChange(index, 'discount', e.target.value)}
                                                inputProps={{ step: "0.01" }}
                                                InputProps={{
                                                    startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                                                }}
                                            />
                                        </TableCell>
                                        <TableCell align="right">
                                            <Typography variant="body2" sx={{ fontWeight: 'bold' }}>₹{parseFloat(item.amount || 0).toFixed(2)}</Typography>
                                        </TableCell>
                                        <TableCell>
                                            <IconButton onClick={() => removeItemRow(index)} color="error" disabled={formData.items.length <= 1}>
                                                <DeleteIcon fontSize="small" />
                                            </IconButton>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </TableContainer>
                <MuiButton onClick={addItemRow} startIcon={<AddIcon />}>Add Another Item</MuiButton>

                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3, mt: 4 }}>
                    <Paper elevation={1} sx={{ p: 2 }}>
                        <Typography variant="h6" gutterBottom>Summary</Typography>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                            <Typography variant="subtitle2">Shipping Charges:</Typography>
                            <TextField
                                size="small"
                                name="shipping_charges"
                                value={formData.shipping_charges}
                                onChange={handleChange}
                                type="number"
                                inputProps={{ step: "0.01", min: "0" }}
                                InputProps={{
                                    startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                                }}
                                sx={{ width: 150 }}
                            />
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                            <Typography variant="subtitle2">Transaction Discount:</Typography>
                            <TextField
                                size="small"
                                name="txn_discount"
                                value={formData.txn_discount}
                                onChange={handleChange}
                                type="number"
                                inputProps={{ step: "0.01", min: "0" }}
                                InputProps={{
                                    startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                                }}
                                sx={{ width: 150 }}
                            />
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2, borderTop: '1px solid', borderColor: 'divider', pt: 1 }}>
                            <Typography variant="h6">Total Amount:</Typography>
                            <Typography variant="h6">₹{totalAmount.toFixed(2)}</Typography>
                        </Box>
                    </Paper>

                    <Paper elevation={1} sx={{ p: 2 }}>
                        <Typography variant="h6" gutterBottom>{formData.transaction_type === 'PURCHASE' ? 'Amount Paid' : 'Amount Received'}</Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <TextField
                                fullWidth
                                size="small"
                                name="paid_amount"
                                value={formData.paid_amount}
                                onChange={(e) => {
                                    handleChange(e);
                                    if (autofillPaid) setAutofillPaid(false);
                                }}
                                type="number"
                                inputProps={{ step: "0.01", min: "0" }}
                                InputProps={{
                                    startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                                }}
                            />
                            <FormControlLabel
                                control={
                                    <Checkbox
                                        checked={autofillPaid}
                                        onChange={(e) => setAutofillPaid(e.target.checked)}
                                    />
                                }
                                label="Use full amount"
                            />
                        </Box>
                        <Box sx={{ mt: 2, p: 1, bgcolor: (totalAmount - formData.paid_amount) > 0 ? 'warning.light' : 'success.light', borderRadius: 1 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Balance Due:</Typography>
                            <Typography variant="h6" sx={{ fontWeight: 'bold' }} color={(totalAmount - formData.paid_amount) > 0 ? 'warning.dark' : 'success.dark'}>
                                ₹{Math.abs(totalAmount - formData.paid_amount).toFixed(2)}
                                <Chip
                                    label={(totalAmount - formData.paid_amount) > 0 ? 'Pending' : (totalAmount - formData.paid_amount) === 0 ? 'Paid' : 'Excess'}
                                    size="small"
                                    color={(totalAmount - formData.paid_amount) > 0 ? 'warning' : (totalAmount - formData.paid_amount) === 0 ? 'success' : 'primary'}
                                    sx={{ ml: 1 }}
                                />
                            </Typography>
                        </Box>
                    </Paper>
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 3 }}>
                    <MuiButton type="button" onClick={() => navigate('/transactions')} variant="outlined" color="secondary" disabled={loading} startIcon={<CancelIcon />}>
                        Cancel
                    </MuiButton>
                    <MuiButton type="submit" variant="contained" color="primary" disabled={loading} startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}>
                        {loading ? 'Saving...' : (isEdit ? 'Update Transaction' : 'Save Transaction')}
                    </MuiButton>
                </Box>
            </Paper>

            {/* Batch Split Modal */}
            {activeBatchItemIndex !== null && (
                <BatchSplitModal
                    item={formData.items[activeBatchItemIndex]}
                    availableBatches={itemBatches[formData.items[activeBatchItemIndex].item] || []}
                    onClose={() => setActiveBatchItemIndex(null)}
                    onSave={(batchDetails, mainBatchNumber) => {
                        handleItemChange(activeBatchItemIndex, 'batch_details', batchDetails);
                        handleItemChange(activeBatchItemIndex, 'batch_number', mainBatchNumber);
                        setActiveBatchItemIndex(null);
                    }}
                    transactionType={formData.transaction_type}
                    allItems={allItems}
                />
            )}
        </Box>
    );
}

// Sub-component for Batch Splitting
function BatchSplitModal({ item, availableBatches, onClose, onSave, transactionType, allItems }) {
    const [details, setDetails] = useState(item.batch_details?.length > 0 ? [...item.batch_details] : [{ batch: '', quantity: item.quantity }]);
    const [singleBatchNumber, setSingleBatchNumber] = useState(item.batch_number || '');
    const [newBatchNumber, setNewBatchNumber] = useState('');
    const [showNewBatchInput, setShowNewBatchInput] = useState(false);

    const itemName = allItems.find(i => i.id === parseInt(item.item))?.name || 'Item';

    const addBatchRow = () => {
        setDetails([...details, { batch: '', quantity: 0 }]);
    };

    const removeBatchRow = (index) => {
        setDetails(details.filter((_, i) => i !== index));
    };

    const updateDetail = (index, field, value) => {
        const newDetails = [...details];
        newDetails[index][field] = value;
        setDetails(newDetails);
    };

    const totalAssigned = details.reduce((sum, d) => sum + parseFloat(d.quantity || 0), 0);
    const isMismatch = parseFloat(totalAssigned).toFixed(2) !== parseFloat(item.quantity).toFixed(2);

    const handleSave = () => {
        if (newBatchNumber.trim()) {
            onSave([], newBatchNumber.trim());
            return;
        }

        if (details.length === 1 && details[0].batch) {
            const batchObj = availableBatches.find(b => b.batch === parseInt(details[0].batch));
            onSave([], batchObj ? batchObj.batch_number : '');
        } else {
            const validDetails = details.filter(d => d.batch && d.quantity > 0);
            onSave(validDetails, '');
        }
    };

    return (
        <Dialog open={true} onClose={onClose} maxWidth="md" fullWidth>
            <DialogTitle>
                Select Batches for {itemName}
                <IconButton
                    aria-label="close"
                    onClick={onClose}
                    sx={{
                        position: 'absolute',
                        right: 8,
                        top: 8,
                        color: (theme) => theme.palette.grey[500],
                    }}
                >
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            <DialogContent dividers>
                <Alert severity="info" sx={{ mb: 2 }}>
                    <strong>Line Quantity:</strong> {item.quantity} units
                </Alert>

                {transactionType === 'PURCHASE' && (
                    <Box sx={{ mb: 2 }}>
                        <MuiButton
                            type="button"
                            onClick={() => setShowNewBatchInput(!showNewBatchInput)}
                            variant="outlined"
                            size="small"
                            sx={{ mb: 1 }}
                        >
                            {showNewBatchInput ? '- Cancel New Batch' : '+ Create New Batch'}
                        </MuiButton>

                        {showNewBatchInput && (
                            <TextField
                                fullWidth
                                size="small"
                                placeholder="Enter new batch number"
                                value={newBatchNumber}
                                onChange={(e) => setNewBatchNumber(e.target.value)}
                                sx={{ mt: 1 }}
                            />
                        )}
                    </Box>
                )}

                {!showNewBatchInput && (
                    <>
                        <TableContainer component={Paper} sx={{ mb: 2 }}>
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell sx={{ width: '60%' }}>Batch</TableCell>
                                        <TableCell sx={{ width: '30%' }}>Quantity</TableCell>
                                        <TableCell sx={{ width: '10%' }}></TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {details.map((detail, idx) => {
                                        const batchItem = availableBatches.find(b => b.batch === parseInt(detail.batch));
                                        return (
                                            <TableRow key={idx}>
                                                <TableCell>
                                                    <FormControl fullWidth size="small">
                                                        <Select
                                                            value={detail.batch}
                                                            onChange={(e) => updateDetail(idx, 'batch', e.target.value)}
                                                            displayEmpty
                                                        >
                                                            <MenuItem value=""><em>Select Batch</em></MenuItem>
                                                            {availableBatches.map(b => (
                                                                <MenuItem key={b.batch} value={b.batch}>
                                                                    {b.batch_number} (Stock: {b.current_stock})
                                                                </MenuItem>
                                                            ))}
                                                        </Select>
                                                    </FormControl>
                                                </TableCell>
                                                <TableCell>
                                                    <TextField
                                                        fullWidth
                                                        size="small"
                                                        type="number"
                                                        value={detail.quantity}
                                                        onChange={(e) => updateDetail(idx, 'quantity', e.target.value)}
                                                        inputProps={{ step: "0.01" }}
                                                    />
                                                </TableCell>
                                                <TableCell align="center">
                                                    <IconButton onClick={() => removeBatchRow(idx)} disabled={details.length <= 1} color="error" size="small">
                                                        <DeleteIcon fontSize="small" />
                                                    </IconButton>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </TableContainer>

                        <MuiButton type="button" onClick={addBatchRow} startIcon={<AddIcon />}>Add Another Batch</MuiButton>

                        {isMismatch && (
                            <Alert severity="warning" sx={{ mt: 2 }}>
                                ⚠️ Total quantity ({totalAssigned.toFixed(2)}) does not match line quantity ({item.quantity.toFixed(2)})
                            </Alert>
                        )}
                    </>
                )}
            </DialogContent>
            <DialogActions>
                <MuiButton onClick={onClose} variant="outlined" color="secondary" startIcon={<CancelIcon />}>Cancel</MuiButton>
                <MuiButton
                    onClick={handleSave}
                    variant="contained"
                    color="primary"
                    disabled={!showNewBatchInput && (isMismatch || details.some(d => !d.batch || d.quantity <= 0))}
                    startIcon={<SaveIcon />}
                >
                    Apply Batches
                </MuiButton>
            </DialogActions>
        </Dialog>
    );
}

TransactionForm.propTypes = {
    // No explicit props, as it's a page component, but keep for consistency if it were to receive props.
};

BatchSplitModal.propTypes = {
    item: PropTypes.object.isRequired,
    availableBatches: PropTypes.array.isRequired,
    onClose: PropTypes.func.isRequired,
    onSave: PropTypes.func.isRequired,
    transactionType: PropTypes.string.isRequired,
    allItems: PropTypes.array.isRequired,
};

export default TransactionForm;