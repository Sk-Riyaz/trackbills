import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import transactionService from '../../services/transactionService';
import './TransactionList.css';

function TransactionList() {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const navigate = useNavigate();

    const [filter, setFilter] = useState({
        type: '',
        search: ''
    });

    useEffect(() => {
        fetchTransactions();
    }, [filter]);

    const fetchTransactions = async () => {
        try {
            setLoading(true);
            const data = await transactionService.getTransactions({
                transaction_type: filter.type || undefined,
                search: filter.search || undefined
            });
            setTransactions(data.results || data);
            setError(null);
        } catch (err) {
            console.error('Error fetching transactions:', err);
            setError('Failed to load transactions');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this transaction? This will reverse stock changes.')) {
            try {
                await transactionService.deleteTransaction(id);
                fetchTransactions();
            } catch (err) {
                alert('Failed to delete transaction');
            }
        }
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    return (
        <div className="transaction-list-container">
            <div className="list-header">
                <div>
                    <h1>💰 Transactions</h1>
                    <p>Track all your purchases and sales record</p>
                </div>
                <div className="header-actions">
                    <button
                        onClick={() => navigate('/transactions/purchases/new?type=purchase')}
                        className="btn btn-purchase"
                    >
                        📥 Add Purchase
                    </button>
                    <button
                        onClick={() => navigate('/transactions/sales/new?type=sale')}
                        className="btn btn-sale"
                    >
                        📤 Add Sale
                    </button>
                </div>
            </div>

            <div className="filters-bar">
                <div className="search-box">
                    <span>🔍</span>
                    <input
                        type="text"
                        placeholder="Search by number or party..."
                        value={filter.search}
                        onChange={(e) => setFilter({ ...filter, search: e.target.value })}
                    />
                </div>
                <div className="filter-group">
                    <select
                        value={filter.type}
                        onChange={(e) => setFilter({ ...filter, type: e.target.value })}
                    >
                        <option value="">All Types</option>
                        <option value="PURCHASE">Purchases</option>
                        <option value="SALE">Sales</option>
                    </select>
                </div>
            </div>

            {loading ? (
                <div className="loading-state">
                    <div className="spinner"></div>
                    <p>Loading transactions...</p>
                </div>
            ) : error ? (
                <div className="error-state">
                    <p>{error}</p>
                    <button onClick={fetchTransactions}>Retry</button>
                </div>
            ) : transactions.length === 0 ? (
                <div className="empty-state">
                    <p>No transactions found</p>
                    <small>Try adjusting your filters or add a new transaction</small>
                </div>
            ) : (
                <div className="table-responsive">
                    <table className="transaction-table">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Number</th>
                                <th>Party</th>
                                <th>Type</th>
                                <th className="text-right">Total</th>
                                <th className="text-right">Paid</th>
                                <th>Items</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {transactions.map(t => (
                                <tr key={t.id} className={t.transaction_type.toLowerCase()}>
                                    <td>{formatDate(t.transaction_date)}</td>
                                    <td className="font-semibold">{t.transaction_number}</td>
                                    <td>{t.party_name}</td>
                                    <td>
                                        <span className={`badge badge-${t.transaction_type.toLowerCase()}`}>
                                            {t.transaction_type}
                                        </span>
                                    </td>
                                    <td className="text-right font-bold">₹{parseFloat(t.total_amount).toFixed(2)}</td>
                                    <td className="text-right">₹{parseFloat(t.paid_amount || 0).toFixed(2)}</td>
                                    <td>{t.item_count} items</td>
                                    <td className="actions-cell">
                                        <button
                                            onClick={() => navigate(`/transactions/${t.id}`)}
                                            className="btn-icon"
                                            title="View"
                                        >👁️</button>
                                        <button
                                            onClick={() => navigate(`/transactions/${t.id}/edit`)}
                                            className="btn-icon"
                                            title="Edit"
                                        >✏️</button>
                                        <button
                                            onClick={() => handleDelete(t.id)}
                                            className="btn-icon btn-danger"
                                            title="Delete"
                                        >🗑️</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

export default TransactionList;
