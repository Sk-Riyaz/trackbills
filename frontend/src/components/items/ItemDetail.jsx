import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import itemService from '../../services/itemService.js';
import './ItemDetail.css';

function ItemDetail() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [item, setItem] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchItem();
    }, [id]);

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
        // TODO: Navigate to manufacturing page when implemented
        navigate(`/manufacturing/recipes?item=${id}`);
    };

    const handleBack = () => {
        navigate('/items');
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
                <button onClick={handleBack} className="btn btn-secondary">
                    ← Back to Items
                </button>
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
                        <button
                            onClick={handleManufacture}
                            className="btn btn-success"
                        >
                            🏭 Manufacture Item
                        </button>
                    )}
                    <button onClick={handleEdit} className="btn btn-primary">
                        ✏️ Edit
                    </button>
                    <button onClick={handleBack} className="btn btn-secondary">
                        ← Back
                    </button>
                </div>
            </div>

            <div className="detail-content">
                {/* Basic Information */}
                <div className="detail-section">
                    <h2 className="section-title">📋 Basic Information</h2>
                    <div className="info-grid">
                        <div className="info-item">
                            <label>Item Name</label>
                            <div className="info-value">{item.name}</div>
                        </div>

                        {item.code && (
                            <div className="info-item">
                                <label>Item Code</label>
                                <div className="info-value">{item.code}</div>
                            </div>
                        )}

                        <div className="info-item">
                            <label>Unit of Measure</label>
                            <div className="info-value">
                                {item.unit ?
                                    (typeof item.unit === 'object' ? item.unit.name : item.unit)
                                    : '—'}
                            </div>
                        </div>

                        {item.categories && item.categories.length > 0 && (
                            <div className="info-item">
                                <label>Categories</label>
                                <div className="info-value">
                                    <div className="category-tags">
                                        {item.categories.map((cat, idx) => (
                                            <span key={idx} className="tag">
                                                {typeof cat === 'object' ? cat.name : cat}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {item.description && (
                            <div className="info-item full-width">
                                <label>Description</label>
                                <div className="info-value">{item.description}</div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Pricing Information */}
                <div className="detail-section">
                    <h2 className="section-title">💰 Pricing</h2>
                    <div className="info-grid">
                        <div className="info-item">
                            <label>Purchase Price</label>
                            <div className="info-value price">₹{parseFloat(item.purchase_price || 0).toFixed(2)}</div>
                        </div>

                        <div className="info-item">
                            <label>Sale Price</label>
                            <div className="info-value price">₹{parseFloat(item.sale_price || 0).toFixed(2)}</div>
                        </div>

                        <div className="info-item">
                            <label>Discount Percentage</label>
                            <div className="info-value">{parseFloat(item.sale_discount_percentage || 0).toFixed(2)}%</div>
                        </div>

                        <div className="info-item">
                            <label>Discount Amount</label>
                            <div className="info-value price">₹{parseFloat(item.sale_discount_amount || 0).toFixed(2)}</div>
                        </div>
                    </div>
                </div>

                {/* Stock Management */}
                <div className="detail-section">
                    <h2 className="section-title">📊 Stock Management</h2>
                    <div className="info-grid">
                        <div className="info-item">
                            <label>Opening Stock</label>
                            <div className="info-value">{parseFloat(item.opening_stock || 0).toFixed(2)}</div>
                        </div>

                        <div className="info-item">
                            <label>Current Stock</label>
                            <div className={`info-value ${item.is_low_stock ? 'low-stock' : ''}`}>
                                {parseFloat(item.current_stock || 0).toFixed(2)}
                                {item.is_low_stock && <span className="badge badge-warning">Low Stock</span>}
                            </div>
                        </div>

                        <div className="info-item">
                            <label>Minimum Stock Alert Level</label>
                            <div className="info-value">{parseFloat(item.min_stock_qty || 0).toFixed(2)}</div>
                        </div>

                        <div className="info-item">
                            <label>Average Cost</label>
                            <div className="info-value price">₹{parseFloat(item.average_cost || 0).toFixed(2)}</div>
                        </div>
                    </div>
                </div>

                {/* Options & Features */}
                <div className="detail-section">
                    <h2 className="section-title">⚙️ Options</h2>
                    <div className="info-grid">
                        <div className="info-item">
                            <label>Manufacturing Item</label>
                            <div className="info-value">
                                <span className={`badge ${item.is_manufacturing ? 'badge-success' : 'badge-secondary'}`}>
                                    {item.is_manufacturing ? '✓ Yes' : '✗ No'}
                                </span>
                            </div>
                        </div>

                        <div className="info-item">
                            <label>Batch Tracking</label>
                            <div className="info-value">
                                <span className={`badge ${item.is_batch_tracking ? 'badge-success' : 'badge-secondary'}`}>
                                    {item.is_batch_tracking ? '✓ Yes' : '✗ No'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Recipe Section (Only for manufacturing items) */}
                {item.is_manufacturing && item.recipe && (
                    <div className="detail-section recipe-detail-section">
                        <h2 className="section-title">🥣 Manufacturing Recipe</h2>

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
                            <p className="empty-message">No ingredients defined for this recipe.</p>
                        )}

                        {item.recipe.description && (
                            <div className="recipe-notes">
                                <label>Recipe Notes</label>
                                <div className="notes-box">{item.recipe.description}</div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default ItemDetail;
