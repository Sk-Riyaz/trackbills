import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import itemService from '../../services/itemService.js';
import DeleteConfirmationModal from '../commons/DeleteConfirmationModal.jsx';
import './ItemList.css';

function ItemList() {
    const navigate = useNavigate();
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

    // Modal states
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [expandedRows, setExpandedRows] = useState(new Set());

    useEffect(() => {
        fetchItems();
    }, []);

    const fetchItems = async (search = '') => {
        try {
            setLoading(true);
            setError(null);
            const data = await itemService.getItems(search);
            setItems(data.results || data);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to load items');
            console.error('Error fetching items:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        fetchItems(searchTerm);
    };

    const handleDeleteClick = (item) => {
        setSelectedItem(item);
        setDeleteModalOpen(true);
    };

    const handleDeleteConfirm = async () => {
        try {
            await itemService.deleteItem(selectedItem.id);
            setDeleteModalOpen(false);
            setSelectedItem(null);
            fetchItems(searchTerm);
        } catch (err) {
            alert('Failed to delete item: ' + (err.response?.data?.detail || err.message));
        }
    };

    const toggleRowExpansion = (itemId) => {
        setExpandedRows(prev => {
            const next = new Set(prev);
            if (next.has(itemId)) {
                next.delete(itemId);
            } else {
                next.add(itemId);
            }
            return next;
        });
    };

    const getStockStatus = (item) => {
        const stock = parseFloat(item.current_stock || 0);
        const minStock = parseFloat(item.min_stock_qty || 0);

        if (stock <= 0) return { label: 'Out of Stock', className: 'stock-out' };
        if (stock <= minStock) return { label: 'Low Stock', className: 'stock-low' };
        return { label: 'In Stock', className: 'stock-ok' };
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading items...</p>
            </div>
        );
    }

    return (
        <div className="item-list-container">
            {/* Section Header with CRUD Buttons */}
            <div className="section-header">
                <div className="section-title">
                    <h1>📦 Items</h1>
                    <p className="section-subtitle">Manage your inventory items</p>
                </div>
                <div className="section-actions">
                    <Link to="/items/new" className="btn btn-create">
                        <span className="btn-icon">➕</span>
                        Add Item
                    </Link>
                    <Link to="/items/bulk" className="btn btn-secondary">
                        <span className="btn-icon">📥</span>
                        Bulk Import
                    </Link>
                    <button className="btn btn-secondary">
                        <span className="btn-icon">📤</span>
                        Export
                    </button>
                </div>
            </div>

            <div className="search-bar">
                <form onSubmit={handleSearch}>
                    <input
                        type="text"
                        placeholder="Search by name or code..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="search-input"
                    />
                    <button type="submit" className="btn btn-search">Search</button>
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => {
                            setSearchTerm('');
                            fetchItems('');
                        }}
                    >
                        Clear
                    </button>
                </form>
            </div>

            {error && (
                <div className="alert alert-error">
                    <strong>Error:</strong> {error}
                </div>
            )}

            {items.length === 0 ? (
                <div className="empty-state">
                    <h3>No items found</h3>
                    <p>Start by adding your first inventory item</p>
                    <Link to="/items/new" className="btn btn-create">
                        + Add Item
                    </Link>
                </div>
            ) : (
                <div className="item-table-container">
                    <table className="item-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Code</th>
                                <th>Unit</th>
                                <th className="category-col">Category</th>
                                <th>Stock</th>
                                <th>Purchase Price</th>
                                <th>Sale Price</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item) => {
                                const stockStatus = getStockStatus(item);
                                return (
                                    <tr key={item.id} className="clickable-row" onClick={() => navigate(`/items/${item.id}`)}>
                                        <td>
                                            <strong>{item.name}</strong>
                                            {item.description && <div className="text-muted">{item.description}</div>}
                                        </td>
                                        <td>
                                            <strong>{item.code || '-'}</strong>
                                        </td>
                                        <td>{item.unit?.name || '-'}</td>
                                        <td className="category-col" onClick={(e) => {
                                            if (item.categories?.length > 2) {
                                                e.stopPropagation();
                                                toggleRowExpansion(item.id);
                                            }
                                        }}>
                                            <div className="category-cell">
                                                {item.categories && item.categories.length > 0 ? (
                                                    <div className="category-tags-wrapper">
                                                        {item.categories
                                                            .slice(0, expandedRows.has(item.id) ? item.categories.length : 2)
                                                            .map((category, idx) => (
                                                                <span key={idx} className="category-tag-pill">
                                                                    {typeof category === 'object' ? category.name : category}
                                                                </span>
                                                            ))}
                                                        {item.categories.length > 2 && (
                                                            <span className="category-more-badge">
                                                                {expandedRows.has(item.id) ? 'show less' : `+${item.categories.length - 2} categories`}
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    '-'
                                                )}
                                            </div>
                                        </td>
                                        <td>
                                            <span className={`stock-badge ${stockStatus.className}`}>
                                                {parseFloat(item.current_stock || 0).toFixed(2)}
                                            </span>
                                        </td>
                                        <td>₹{parseFloat(item.purchase_price || 0).toFixed(2)}</td>
                                        <td>₹{parseFloat(item.sale_price || 0).toFixed(2)}</td>
                                        <td>
                                            <span className={`badge ${stockStatus.className}`}>
                                                {stockStatus.label}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="item-footer">
                <p>Total Items: {items.length}</p>
            </div>

            {/* Delete Confirmation Modal */}
            <DeleteConfirmationModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                onConfirm={handleDeleteConfirm}
                itemName={selectedItem?.name}
                itemType="item"
            />
        </div>
    );
}

export default ItemList;
