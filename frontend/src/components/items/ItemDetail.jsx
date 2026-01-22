import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import itemService from '../../services/itemService.js';
import Modal from '../ui/Modal.jsx';
import TextField from '@mui/material/TextField';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import MuiButton from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import manufacturingService from '../../services/manufacturingService.js';
import transactionService from '../../services/transactionService';
// import './ItemDetail.css'; // Removed as custom CSS is being replaced by MUI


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
        console.log('Manufacture button clicked');
        setShowManufactureModal(true);
    };

    const handleCloseModal = () => {
        console.log('Close modal button clicked');
        setShowManufactureModal(false);
    };

    const handleBack = () => {
        navigate('/items');
    };

    const [manufactureQuantity, setManufactureQuantity] = useState(1);

    const handleManufactureSubmit = async (e) => {
        e.preventDefault();
        try {
            await manufacturingService.manufactureItem(item.id, manufactureQuantity);
            setShowManufactureModal(false);
            setManufactureQuantity(1); // Reset quantity
            fetchItem(); // Refresh item data to show updated stock
            alert('Item manufactured successfully!');
        } catch (err) {
            console.error('Error manufacturing item:', err);
            setErrorMessage(err.response?.data?.detail || err.message);
            setShowErrorModal(true);
        }
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading item details...</p>
            </div>
        );
    }

    if (error || !item) {
        return (
            <div className="error-container">
                <div className="alert alert-error">
                    <strong>Error:</strong> {error || 'Item not found'}
                </div>
                <MuiButton onClick={handleBack} variant="contained" color="secondary">
                    ← Back to Items
                </MuiButton>
            </div>
        );
    }

    return (
        <div className="item-detail-container">
            <div className="detail-header">
                <div className="header-content">
                    <h1>📦 {item.name}</h1>
                    {item.code && <p className="item-code">Code: {item.code}</p>}
                </div>
                <div className="header-actions">
                    {item.is_manufacturing && (
                        <MuiButton
                            onClick={handleManufacture}
                            variant="contained"
                            color="success"
                            sx={{ mr: 1 }}
                        >
                            🏭 Manufacture Item
                        </MuiButton>
                    )}
                    <MuiButton onClick={handleEdit} variant="contained" color="primary" sx={{ mr: 1 }}>
                        ✏️ Edit
                    </MuiButton>
                    <MuiButton onClick={handleBack} variant="outlined" color="secondary">
                        ← Back
                    </MuiButton>
                </div>
            </div>

            <div className="detail-content">
                {/* Basic Information */}
                <div className="detail-section">
                    <Typography variant="h6" gutterBottom>📋 Basic Information</Typography>
                    <div className="info-grid">
                        <div className="info-item">
                            <Typography variant="subtitle2">Item Name</Typography>
                            <Typography variant="body1">{item.name}</Typography>
                        </div>

                        {item.code && (
                            <div className="info-item">
                                <Typography variant="subtitle2">Item Code</Typography>
                                <Typography variant="body1">{item.code}</Typography>
                            </div>
                        )}

                        <div className="info-item">
                            <Typography variant="subtitle2">Unit of Measure</Typography>
                            <Typography variant="body1">
                                {item.unit ?
                                    (typeof item.unit === 'object' ? item.unit.name : item.unit)
                                    : '—'}
                            </Typography>
                        </div>

                        {item.categories && item.categories.length > 0 && (
                            <div className="info-item">
                                <Typography variant="subtitle2">Categories</Typography>
                                <Typography variant="body1">
                                    <div className="category-tags">
                                        {item.categories.map((cat, idx) => (
                                            <span key={idx} className="tag">
                                                {typeof cat === 'object' ? cat.name : cat}
                                            </span>
                                        ))}
                                    </div>
                                </Typography>
                            </div>
                        )}

                        {item.description && (
                            <div className="info-item full-width">
                                <Typography variant="subtitle2">Description</Typography>
                                <Typography variant="body1">{item.description}</Typography>
                            </div>
                        )}
                    </div>
                </div>

                {/* Pricing Information */}
                <div className="detail-section">
                    <Typography variant="h6" gutterBottom>💰 Pricing</Typography>
                    <div className="info-grid">
                        <div className="info-item">
                            <Typography variant="subtitle2">Purchase Price</Typography>
                            <Typography variant="body1" className="price">₹{parseFloat(item.purchase_price || 0).toFixed(2)}</Typography>
                        </div>

                        <div className="info-item">
                            <Typography variant="subtitle2">Sale Price</Typography>
                            <Typography variant="body1" className="price">₹{parseFloat(item.sale_price || 0).toFixed(2)}</Typography>
                        </div>

                        <div className="info-item">
                            <Typography variant="subtitle2">Discount Percentage</Typography>
                            <Typography variant="body1">{parseFloat(item.sale_discount_percentage || 0).toFixed(2)}%</Typography>
                        </div>

                        <div className="info-item">
                            <Typography variant="subtitle2">Discount Amount</Typography>
                            <Typography variant="body1" className="price">₹{parseFloat(item.sale_discount_amount || 0).toFixed(2)}</Typography>
                        </div>
                    </div>
                </div>

                {/* Stock Management */}
                <div className="detail-section">
                    <Typography variant="h6" gutterBottom>📊 Stock Management</Typography>
                    <div className="info-grid">
                        <div className="info-item">
                            <Typography variant="subtitle2">Opening Stock</Typography>
                            <Typography variant="body1">{parseFloat(item.opening_stock || 0).toFixed(2)}</Typography>
                        </div>

                        <div className="info-item">
                            <Typography variant="subtitle2">Current Stock</Typography>
                            <Typography variant="body1" className={`info-value ${item.is_low_stock ? 'low-stock' : ''}`}>
                                {parseFloat(item.current_stock || 0).toFixed(2)}
                                {item.is_low_stock && <span className="badge badge-warning">Low Stock</span>}
                            </Typography>
                        </div>

                        <div className="info-item">
                            <Typography variant="subtitle2">Minimum Stock Alert Level</Typography>
                            <Typography variant="body1">{parseFloat(item.min_stock_qty || 0).toFixed(2)}</Typography>
                        </div>

                        <div className="info-item">
                            <Typography variant="subtitle2">Average Cost</Typography>
                            <Typography variant="body1" className="price">₹{parseFloat(item.average_cost || 0).toFixed(2)}</Typography>
                        </div>
                    </div>
                </div>

                {/* Options & Features */}
                <div className="detail-section">
                    <Typography variant="h6" gutterBottom>⚙️ Options</Typography>
                    <div className="info-grid">
                        <div className="info-item">
                            <Typography variant="subtitle2">Manufacturing Item</Typography>
                            <Typography variant="body1">
                                <span className={`badge ${item.is_manufacturing ? 'badge-success' : 'badge-secondary'}`}>
                                    {item.is_manufacturing ? '✓ Yes' : '✗ No'}
                                </span>
                            </Typography>
                        </div>

                        <div className="info-item">
                            <Typography variant="subtitle2">Batch Tracking</Typography>
                            <Typography variant="body1">
                                <span className={`badge ${item.is_batch_tracking ? 'badge-success' : 'badge-secondary'}`}>
                                    {item.is_batch_tracking ? '✓ Yes' : '✗ No'}
                                </span>
                            </Typography>
                        </div>
                    </div>
                </div>

                {/* Recipe Section (Only for manufacturing items) */}
                {item.is_manufacturing && item.recipe && (
                    <div className="detail-section recipe-detail-section">
                        <Typography variant="h6" gutterBottom>🥣 Manufacturing Recipe</Typography>

                        {item.recipe.ingredients && item.recipe.ingredients.length > 0 ? (
                            <div className="recipe-table-wrapper">
                                <table className="recipe-table">
                                    <thead>
                                        <tr>
                                            <th>Ingredient</th>
                                            <th>Code</th>
                                            <th>Quantity</th>
                                            <th>Unit</th>
                                            <th>Purchase Cost</th>
                                            <th>Total Cost</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {item.recipe.ingredients.map((ing, idx) => (
                                            <tr key={idx}>
                                                <td className="font-semibold">{ing.raw_material_name}</td>
                                                <td className="text-secondary">{ing.raw_material_code || '—'}</td>
                                                <td className="font-medium">{parseFloat(ing.quantity_needed).toFixed(3)}</td>
                                                <td>
                                                    <span className="unit-badge">
                                                        {ing.raw_material_unit || 'Units'}
                                                    </span>
                                                </td>
                                                <td className="price">₹{parseFloat(ing.purchase_price || 0).toFixed(2)}</td>
                                                <td className="price font-semibold">₹{parseFloat(ing.total_cost || 0).toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <Typography variant="body2" className="empty-message">No ingredients defined for this recipe.</Typography>
                        )}

                        {item.recipe.description && (
                            <div className="recipe-notes">
                                <Typography variant="subtitle2">Recipe Notes</Typography>
                                <Typography variant="body2" className="notes-box">{item.recipe.description}</Typography>
                            </div>
                        )}
                    </div>
                )}

                {/* Associated Transactions Section */}
                <div className="detail-section">
                    <Typography variant="h6" gutterBottom>🔄 Associated Transactions & Stock Events</Typography>
                    {(itemTransactionsLoading || itemStockLedgerLoading) ? (
                        <Typography>Loading associated events...</Typography>
                    ) : (itemTransactions.length === 0 && itemStockLedgerEvents.length === 0) ? (
                        <Typography>No transactions or stock events found for this item.</Typography>
                    ) : (
                        <div className="table-responsive">
                            <table className="transaction-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Type</th>
                                        <th>Ref. No.</th>
                                        <th>Party/Source</th>
                                        <th className="text-right">Quantity/Amount</th>
                                        <th>Notes</th>
                                    </tr>
                                </thead>
                                <tbody>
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
                                    }))]
                                        .sort((a, b) => new Date(b.date) - new Date(a.date))
                                        .map(event => (
                                            <tr key={event.id} className="cursor-pointer" onClick={() => event.link && navigate(event.link)}>
                                                <td>{formatDate(event.date)}</td>
                                                <td>
                                                    <span className={`badge badge-${event.type.toLowerCase()}`}>
                                                        {event.type === 'MFG_IN' ? 'Manufacture In' : event.type === 'MFG_OUT' ? 'Manufacture Out' : event.type}
                                                    </span>
                                                </td>
                                                <td>{event.ref_no}</td>
                                                <td>{event.party_source}</td>
                                                <td className="text-right font-bold">{event.type === 'MFG_IN' || event.type === 'MFG_OUT' ? parseFloat(event.quantity_amount).toFixed(3) : `₹${parseFloat(event.quantity_amount).toFixed(2)}`}</td>
                                                <td>{event.notes}</td>
                                            </tr>
                                        ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Manufacture Item Modal */}
            {showManufactureModal && (
                <Modal isOpen={showManufactureModal} onClose={handleCloseModal} title={`Manufacture ${item.name}`}>
                    <form onSubmit={handleManufactureSubmit} className="manufacture-form">
                        <DialogContent dividers>
                            <TextField
                                fullWidth
                                label="Quantity to Manufacture"
                                type="number"
                                id="manufactureQuantity"
                                value={manufactureQuantity}
                                onChange={(e) => setManufactureQuantity(e.target.value)}
                                inputProps={{ min: "1" }}
                                required
                                variant="outlined"
                                margin="normal"
                            />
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
                </Modal>
            )}

            {/* Error Modal */}
            <Modal
                isOpen={showErrorModal}
                onClose={() => setShowErrorModal(false)}
                title="Manufacturing Error"
            >
                <DialogContent dividers>
                    <Typography variant="body1">{errorMessage}</Typography>
                </DialogContent>
                <DialogActions>
                    <MuiButton onClick={() => setShowErrorModal(false)} variant="contained" color="primary">
                        OK
                    </MuiButton>
                </DialogActions>
            </Modal>
        </div>
    );
}

export default ItemDetail;