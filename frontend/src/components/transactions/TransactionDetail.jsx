import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import transactionService from '../../services/transactionService';
import './TransactionDetail.css';

function TransactionDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [transaction, setTransaction] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchTransaction = async () => {
            try {
                setLoading(true);
                const data = await transactionService.getTransaction(id);
                setTransaction(data);
                setError(null);
            } catch (err) {
                console.error('Error fetching transaction:', err);
                setError('Failed to load transaction details');
            } finally {
                setLoading(false);
            }
        };

        fetchTransaction();
    }, [id]);

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const handleDelete = async () => {
        if (window.confirm('Are you sure you want to delete this transaction? This will reverse stock changes.')) {
            try {
                await transactionService.deleteTransaction(id);
                navigate('/transactions');
            } catch (err) {
                alert('Failed to delete transaction');
            }
        }
    };

    if (loading) return <div className="loading-state">Loading transaction...</div>;
    if (error) return <div className="error-state">{error}</div>;
    if (!transaction) return <div className="error-state">Transaction not found</div>;

    const itemsTotal = transaction.items.reduce((sum, item) => sum + parseFloat(item.amount), 0);

    return (
        <div className="transaction-detail-container">
            <div className="detail-header">
                <div>
                    <div className="title-row">
                        <h1>Transaction: {transaction.transaction_number}</h1>
                        <span className={`badge badge-${transaction.transaction_type.toLowerCase()}`}>
                            {transaction.transaction_type}
                        </span>
                    </div>
                    <p className="subtitle">Recorded on {formatDate(transaction.transaction_date)}</p>
                </div>
                <div className="header-actions">
                    {/* <button onClick={() => navigate('/transactions')} className="btn btn-secondary">
                        Back to List
                    </button> */}
                    <button
                        onClick={() => navigate(`/transactions/${transaction.id}/edit`)}
                        className="btn btn-primary"
                    >
                        Edit Transaction
                    </button>
                    <button onClick={handleDelete} className="btn btn-danger">
                        Delete
                    </button>
                </div>
            </div>

            <div className="detail-grid">
                <div className="detail-card">
                    <h3>Party Information</h3>
                    <div className="info-row">
                        <label>Name:</label>
                        <span>{transaction.party_name}</span>
                    </div>
                    {transaction.party_gstin && (
                        <div className="info-row">
                            <label>GSTIN:</label>
                            <span>{transaction.party_gstin}</span>
                        </div>
                    )}
                </div>

                <div className="detail-card">
                    <h3>Financial Summary</h3>
                    <div className="info-row">
                        <label>Subtotal (Items):</label>
                        <span>₹{itemsTotal.toFixed(2)}</span>
                    </div>
                    <div className="info-row">
                        <label>Shipping Charges:</label>
                        <span>₹{parseFloat(transaction.shipping_charges || 0).toFixed(2)}</span>
                    </div>
                    <div className="info-row">
                        <label>Transaction Discount:</label>
                        <span className="text-danger">- ₹{parseFloat(transaction.txn_discount || 0).toFixed(2)}</span>
                    </div>
                    <div className="info-row total">
                        <label>Total Amount:</label>
                        <span>₹{parseFloat(transaction.total_amount).toFixed(2)}</span>
                    </div>
                    <div className="info-row highlighted">
                        <label>{transaction.transaction_type === 'PURCHASE' ? 'Amount Paid:' : 'Amount Received:'}</label>
                        <span className="font-bold">₹{parseFloat(transaction.paid_amount || 0).toFixed(2)}</span>
                    </div>
                </div>
            </div>

            <div className="items-card">
                <h3>Items</h3>
                <div className="table-responsive">
                    <table className="items-table">
                        <thead>
                            <tr>
                                <th>Item Name</th>
                                <th>Batch</th>
                                <th className="text-right">Quantity</th>
                                <th className="text-right">Rate</th>
                                <th className="text-right">Discount</th>
                                <th className="text-right">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {transaction.items.map((item, index) => (
                                <tr key={index}>
                                    <td>{item.item_name}</td>
                                    <td>{item.batch_number || '-'}</td>
                                    <td className="text-right">{item.quantity}</td>
                                    <td className="text-right">₹{parseFloat(item.txn_item_price).toFixed(2)}</td>
                                    <td className="text-right">₹{parseFloat(item.txn_item_discount).toFixed(2)}</td>
                                    <td className="text-right font-semibold">₹{parseFloat(item.amount).toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {transaction.notes && (
                <div className="notes-card">
                    <h3>Notes / Remarks</h3>
                    <p>{transaction.notes}</p>
                </div>
            )}
        </div>
    );
}

export default TransactionDetail;
