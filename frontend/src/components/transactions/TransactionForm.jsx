import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import transactionService from '../../services/transactionService';
import itemService from '../../services/itemService';
import partyService from '../../services/partyService';
import './TransactionForm.css';

function TransactionForm() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const isEdit = !!id;

    // Determine transaction type from URL or state
    const queryParams = new URLSearchParams(location.search);
    const typeFromQuery = queryParams.get('type')?.toUpperCase();
    const transactionType = typeFromQuery || 'SALE'; // Default to SALE if not specified

    const [formData, setFormData] = useState({
        party: '',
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
        // Allow re-fetch to get latest stock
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

                    // Parse the datetime field into date and time components
                    const transactionDateTime = new Date(transaction.transaction_date);
                    const dateStr = transactionDateTime.toISOString().split('T')[0];
                    const timeStr = transactionDateTime.toTimeString().split(' ')[0].substring(0, 5); // HH:MM

                    const newData = {
                        party: transaction.party,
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

                    // Fetch batches for items that have batch tracking enabled
                    newData.items.forEach(it => {
                        const itemDetail = availableItems.find(i => i.id === it.item);
                        if (itemDetail?.is_batch_tracking) {
                            fetchBatchesForItem(it.item);
                        }
                    });
                } else {
                    // Add one empty row by default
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

            // Auto-fill price if item is selected
            if (field === 'item' && value) {
                const selectedItem = allItems.find(i => i.id === parseInt(value));
                if (selectedItem) {
                    updatedItem.rate = prev.transaction_type === 'PURCHASE'
                        ? (selectedItem.purchase_price || 0)
                        : (selectedItem.sale_price || 0);

                    // Apply default txn_item_discount if sale
                    if (prev.transaction_type === 'SALE') {
                        updatedItem.discount = selectedItem.sale_discount_amount || 0;
                    }

                    // Fetch batches if item selected
                    if (selectedItem.is_batch_tracking) {
                        fetchBatchesForItem(value);
                    }

                    // Reset batch details when item changes
                    updatedItem.batch_number = '';
                    updatedItem.batch_details = [];
                }
            }

            // Calculate item amount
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

    // Auto-fill paid amount when checkbox is enabled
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
            // Combine date and time into ISO datetime string
            const dateTimeString = `${formData.transaction_date}T${formData.transaction_time}:00`;
            const transactionDateTime = new Date(dateTimeString);

            const payload = {
                ...formData,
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

            // Remove the transaction_time field as it's not part of the backend schema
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
        return <div className="loading">Loading transaction...</div>;
    }

    return (
        <div className="transaction-form-container">
            <div className="form-header">
                <h1>
                    {formData.transaction_type === 'PURCHASE' ? '📥 New Purchase' : '📤 New Sale'}
                    {isEdit ? ' (Edit)' : ''}
                </h1>
                <button type="button" onClick={() => navigate('/transactions')} className="btn-close">✕</button>
            </div>

            {submitError && <div className="alert alert-error">{submitError}</div>}

            <form onSubmit={handleSubmit} className="transaction-form">
                <div className="form-top-section">
                    <div className="form-group">
                        <label>Party / Contact *</label>
                        <select
                            name="party"
                            value={formData.party}
                            onChange={handleChange}
                            className={errors.party ? 'error' : ''}
                            required
                        >
                            <option value="">Select a Party</option>
                            {parties.map(p => (
                                <option key={p.id} value={p.id}>{p.name} ({p.party_type})</option>
                            ))}
                        </select>
                        {errors.party && <span className="error-text">{errors.party}</span>}
                    </div>

                    <div className="form-group">
                        <label>Date *</label>
                        <input
                            type="date"
                            name="transaction_date"
                            value={formData.transaction_date}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Time *</label>
                        <input
                            type="time"
                            name="transaction_time"
                            value={formData.transaction_time}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group full-width">
                        <label>Reference / Notes</label>
                        <input
                            type="text"
                            name="notes"
                            value={formData.notes}
                            onChange={handleChange}
                            placeholder="Optional notes or reference number"
                        />
                    </div>
                </div>

                <div className="items-section">
                    <table className="items-table">
                        <thead>
                            <tr>
                                <th>Item</th>
                                <th>Batch</th>
                                <th width="100">Quantity</th>
                                <th width="120">Rate</th>
                                <th width="100">Discount</th>
                                <th width="120">Amount</th>
                                <th width="50"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {formData.items.map((item, index) => (
                                <tr key={index}>
                                    <td>
                                        <select
                                            value={item.item}
                                            onChange={(e) => handleItemChange(index, 'item', e.target.value)}
                                            required
                                        >
                                            <option value="">Select Item</option>
                                            {allItems.map(i => (
                                                <option key={i.id} value={i.id}>{i.name}</option>
                                            ))}
                                        </select>
                                    </td>
                                    <td className="batch-cell">
                                        {item.item && allItems.find(i => i.id === parseInt(item.item))?.is_batch_tracking ? (
                                            <div className="batch-info-container">
                                                <button
                                                    type="button"
                                                    className={`btn-split-batch ${item.batch_details?.length > 0 ? 'active' : ''}`}
                                                    onClick={() => setActiveBatchItemIndex(index)}
                                                >
                                                    {item.batch_details?.length > 0
                                                        ? `📦 Split (${item.batch_details.length})`
                                                        : (item.batch_number ? `📦 ${item.batch_number}` : '📦 Select Batch')}
                                                </button>
                                                {item.batch_details?.length > 0 && (
                                                    <div className="batch-summary-text">
                                                        {item.batch_details.reduce((sum, d) => sum + parseFloat(d.quantity || 0), 0)} units assigned
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="text-muted small">-</span>
                                        )}
                                    </td>
                                    <td>
                                        <input
                                            type="number"
                                            value={item.quantity}
                                            onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                                            step="0.01"
                                            min="0.01"
                                            required
                                        />
                                    </td>
                                    <td>
                                        <div className="input-with-symbol">
                                            <span>₹</span>
                                            <input
                                                type="number"
                                                value={item.rate}
                                                onChange={(e) => handleItemChange(index, 'rate', e.target.value)}
                                                step="0.01"
                                            />
                                        </div>
                                    </td>
                                    <td>
                                        <input
                                            type="number"
                                            value={item.discount}
                                            onChange={(e) => handleItemChange(index, 'discount', e.target.value)}
                                            step="0.01"
                                        />
                                    </td>
                                    <td className="amount-col">
                                        ₹{parseFloat(item.amount || 0).toFixed(2)}
                                    </td>
                                    <td>
                                        <button
                                            type="button"
                                            onClick={() => removeItemRow(index)}
                                            className="btn-remove"
                                            disabled={formData.items.length <= 1}
                                        >✕</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <button type="button" onClick={addItemRow} className="btn-add-item">
                        + Add Another Item
                    </button>
                </div>


                <div className="form-summary">
                    <div className="summary-grid">
                        <div className="form-group">
                            <label>Shipping Charges</label>
                            <div className="input-with-symbol">
                                <span>₹</span>
                                <input
                                    type="number"
                                    name="shipping_charges"
                                    value={formData.shipping_charges}
                                    onChange={handleChange}
                                    step="0.01"
                                    min="0"
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label>Transaction Discount</label>
                            <div className="input-with-symbol">
                                <span>₹</span>
                                <input
                                    type="number"
                                    name="txn_discount"
                                    value={formData.txn_discount}
                                    onChange={handleChange}
                                    step="0.01"
                                    min="0"
                                />
                            </div>
                        </div>

                        <div className="summary-total-box">
                            <div className="total-label">Total Amount</div>
                            <div className="total-value">₹{totalAmount.toFixed(2)}</div>
                        </div>

                        <div className="form-group paid-amount-group">
                            <label>
                                {formData.transaction_type === 'PURCHASE' ? 'Amount Paid' : 'Amount Received'}
                            </label>
                            <div className="paid-amount-wrapper">
                                <div className="input-with-symbol">
                                    <span>₹</span>
                                    <input
                                        type="number"
                                        name="paid_amount"
                                        value={formData.paid_amount}
                                        onChange={(e) => {
                                            handleChange(e);
                                            // Uncheck autofill if user manually edits
                                            if (autofillPaid) setAutofillPaid(false);
                                        }}
                                        step="0.01"
                                        min="0"
                                    />
                                </div>
                                <label className="checkbox-label">
                                    <input
                                        type="checkbox"
                                        checked={autofillPaid}
                                        onChange={(e) => setAutofillPaid(e.target.checked)}
                                    />
                                    <span>Use full amount</span>
                                </label>
                            </div>
                        </div>

                        <div className="balance-display">
                            <span className="balance-label">Balance Due:</span>
                            <span className={`balance-value ${(totalAmount - formData.paid_amount) > 0 ? 'pending' : 'settled'}`}>
                                ₹{Math.abs(totalAmount - formData.paid_amount).toFixed(2)}
                                {(totalAmount - formData.paid_amount) > 0 && <span className="balance-tag">Pending</span>}
                                {(totalAmount - formData.paid_amount) === 0 && <span className="balance-tag settled">Paid</span>}
                                {(totalAmount - formData.paid_amount) < 0 && <span className="balance-tag excess">Excess</span>}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="form-actions">
                    <button type="button" onClick={() => navigate('/transactions')} className="btn-secondary">
                        Cancel
                    </button>
                    <button type="submit" className="btn-primary" disabled={loading}>
                        {loading ? 'Saving...' : (isEdit ? 'Update Transaction' : 'Save Transaction')}
                    </button>
                </div>
            </form>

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
        </div>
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
        // If user entered a new batch number, use that
        if (newBatchNumber.trim()) {
            onSave([], newBatchNumber.trim());
            return;
        }

        // If there's only one batch and it's just the batch number, we can set that as the main batch_number
        if (details.length === 1 && details[0].batch) {
            const batchObj = availableBatches.find(b => b.batch === parseInt(details[0].batch));
            onSave([], batchObj ? batchObj.batch_number : '');
        } else {
            // Filter out empty rows
            const validDetails = details.filter(d => d.batch && d.quantity > 0);
            onSave(validDetails, '');
        }
    };

    return (
        <div className="modal-backdrop">
            <div className="batch-split-modal">
                <div className="modal-header">
                    <h3>Select Batches for {itemName}</h3>
                    <button onClick={onClose} className="btn-close">✕</button>
                </div>

                <div style={{ marginBottom: '1rem', padding: '0.75rem', background: '#f8fafc', borderRadius: '8px', fontSize: '0.9rem' }}>
                    <strong>Line Quantity:</strong> {item.quantity} units
                </div>

                {/* Option to create new batch */}
                {transactionType === 'PURCHASE' && (
                    <div style={{ marginBottom: '1rem' }}>
                        <button
                            type="button"
                            onClick={() => setShowNewBatchInput(!showNewBatchInput)}
                            className="btn-secondary"
                            style={{ fontSize: '0.9rem' }}
                        >
                            {showNewBatchInput ? '- Cancel New Batch' : '+ Create New Batch'}
                        </button>

                        {showNewBatchInput && (
                            <div style={{ marginTop: '0.5rem' }}>
                                <input
                                    type="text"
                                    placeholder="Enter new batch number"
                                    value={newBatchNumber}
                                    onChange={(e) => setNewBatchNumber(e.target.value)}
                                    style={{ width: '100%', padding: '0.5rem' }}
                                />
                            </div>
                        )}
                    </div>
                )}

                {!showNewBatchInput && (
                    <>
                        <table className="batch-split-table">
                            <thead>
                                <tr>
                                    <th>Batch</th>
                                    <th width="120">Quantity</th>
                                    <th width="40"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {details.map((detail, idx) => (
                                    <tr key={idx}>
                                        <td>
                                            <select
                                                value={detail.batch}
                                                onChange={(e) => updateDetail(idx, 'batch', e.target.value)}
                                            >
                                                <option value="">Select Batch</option>
                                                {availableBatches.map(b => (
                                                    <option key={b.batch} value={b.batch}>
                                                        {b.batch_number} (Stock: {b.current_stock})
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                        <td>
                                            <input
                                                type="number"
                                                value={detail.quantity}
                                                onChange={(e) => updateDetail(idx, 'quantity', e.target.value)}
                                                step="0.01"
                                            />
                                        </td>
                                        <td>
                                            <button onClick={() => removeBatchRow(idx)} disabled={details.length <= 1} className="btn-remove">✕</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <button type="button" onClick={addBatchRow} className="btn-add-batch">
                            + Add Another Batch
                        </button>

                        {isMismatch && (
                            <div className="warning-text">
                                ⚠️ Total quantity ({totalAssigned}) does not match line quantity ({item.quantity})
                            </div>
                        )}
                    </>
                )}

                <div className="modal-footer">
                    <button onClick={onClose} className="btn-secondary">Cancel</button>
                    <button
                        onClick={handleSave}
                        className="btn-primary"
                        disabled={!showNewBatchInput && details.some(d => !d.batch || d.quantity <= 0)}
                    >
                        Apply Batches
                    </button>
                </div>
            </div>
        </div>
    );
}

export default TransactionForm;
