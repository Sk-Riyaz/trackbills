import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import itemService from '../services/itemService';
import unitService from '../services/unitService';
import categoryService from '../services/categoryService';
import './ItemForm.css';

function ItemForm() {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = !!id;

    // Form state
    const [formData, setFormData] = useState({
        name: '',
        code: '',
        description: '',
        unit: null,
        categories: [],
        purchase_price: '0',
        sale_price: '0',
        sale_discount_percentage: '0',
        sale_discount_amount: '0',
        opening_stock: '0',
        min_stock_qty: '0',
        is_manufacturing: false,
        is_batch_tracking: false,
    });

    // Dropdown data
    const [units, setUnits] = useState([]);
    const [categories, setCategories] = useState([]);

    // UI state
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [submitError, setSubmitError] = useState('');

    useEffect(() => {
        const loadData = async () => {
            // Always load dropdown data first
            await fetchDropdownData();
            // Then load item data if editing
            if (isEdit) {
                await fetchItem();
            }
        };
        loadData();
    }, [id]);

    const fetchDropdownData = async () => {
        try {
            const [unitsData, categoriesData] = await Promise.all([
                unitService.getUnits(),
                categoryService.getCategories()
            ]);
            const fetchedUnits = unitsData.results || unitsData;
            const fetchedCategories = categoriesData.results || categoriesData;

            setUnits(fetchedUnits);
            setCategories(fetchedCategories);

            return { units: fetchedUnits, categories: fetchedCategories };
        } catch (err) {
            console.error('Error fetching dropdown data:', err);
            return { units: [], categories: [] };
        }
    };

    const fetchItem = async () => {
        try {
            setLoading(true);
            const data = await itemService.getItem(id);

            // Transform unit ID to unit object
            let unitObject = null;
            if (data.unit) {
                // If unit is already an object, use it; otherwise look it up
                if (typeof data.unit === 'object') {
                    unitObject = data.unit;
                } else {
                    unitObject = units.find(u => u.id === data.unit) || null;
                }
            }

            // Transform category IDs to category objects
            let categoryObjects = [];
            if (data.categories && Array.isArray(data.categories)) {
                categoryObjects = data.categories
                    .map(cat => {
                        // If already an object, use it; otherwise look it up
                        if (typeof cat === 'object') {
                            return cat;
                        } else {
                            return categories.find(c => c.id === cat);
                        }
                    })
                    .filter(cat => cat !== undefined); // Remove any that weren't found
            }

            setFormData({
                name: data.name || '',
                code: data.code || '',
                description: data.description || '',
                unit: unitObject,
                categories: categoryObjects,
                purchase_price: data.purchase_price || '0',
                sale_price: data.sale_price || '0',
                sale_discount_percentage: data.sale_discount_percentage || '0',
                sale_discount_amount: data.sale_discount_amount || '0',
                opening_stock: data.opening_stock || '0',
                min_stock_qty: data.min_stock_qty || '0',
                is_manufacturing: data.is_manufacturing || false,
                is_batch_tracking: data.is_batch_tracking || false,
            });
        } catch (err) {
            setSubmitError('Failed to load item data');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
        // Clear error for this field
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const handleUnitChange = (e) => {
        const unitId = parseInt(e.target.value);
        const selectedUnit = units.find(u => u.id === unitId);
        setFormData(prev => ({ ...prev, unit: selectedUnit }));
    };

    const handleCategoryToggle = (categoryId) => {
        setFormData(prev => {
            const isSelected = prev.categories.some(c => c && c.id === categoryId);
            if (isSelected) {
                return {
                    ...prev,
                    categories: prev.categories.filter(c => c && c.id !== categoryId)
                };
            } else {
                const category = categories.find(c => c.id === categoryId);
                // Only add if category was found
                if (category) {
                    return {
                        ...prev,
                        categories: [...prev.categories, category]
                    };
                }
                return prev; // Return unchanged if category not found
            }
        });
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.name.trim()) {
            newErrors.name = 'Item name is required';
        }

        if (!formData.unit) {
            newErrors.unit = 'Please select a unit';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setLoading(true);
        setSubmitError('');

        try {
            const payload = {
                name: formData.name,
                code: formData.code || null,
                description: formData.description || null,
                unit: formData.unit?.id || null, // Send unit ID, not object
                categories: formData.categories
                    .filter(c => c && c.id) // Filter out null/undefined values
                    .map(c => c.id), // Send array of category IDs
                purchase_price: parseFloat(formData.purchase_price) || 0,
                sale_price: parseFloat(formData.sale_price) || 0,
                sale_discount_percentage: parseFloat(formData.sale_discount_percentage) || 0,
                sale_discount_amount: parseFloat(formData.sale_discount_amount) || 0,
                opening_stock: parseFloat(formData.opening_stock) || 0,
                min_stock_qty: parseFloat(formData.min_stock_qty) || 0,
                is_manufacturing: formData.is_manufacturing,
                is_batch_tracking: formData.is_batch_tracking,
            };

            if (isEdit) {
                await itemService.updateItem(id, payload);
            } else {
                await itemService.createItem(payload);
            }

            navigate('/items');
        } catch (err) {
            const errorData = err.response?.data;
            if (errorData && typeof errorData === 'object') {
                setErrors(errorData);
                setSubmitError('Please correct the errors below');
            } else {
                setSubmitError(errorData?.detail || 'Failed to save item');
            }
        } finally {
            setLoading(false);
        }
    };

    if (loading && isEdit && !formData.name) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading item data...</p>
            </div>
        );
    }

    return (
        <div className="item-form-container">
            <div className="form-header">
                <h1>{isEdit ? '✏️ Edit Item' : '➕ Add New Item'}</h1>
                <p className="form-subtitle">
                    {isEdit ? 'Update item information' : 'Create a new inventory item'}
                </p>
            </div>

            {submitError && (
                <div className="alert alert-error">
                    <strong>Error:</strong> {submitError}
                </div>
            )}

            <form onSubmit={handleSubmit} className="item-form">
                {/* Basic Information */}
                <div className="form-section">
                    <h2 className="section-title">📋 Basic Information</h2>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="name">Item Name *</label>
                            <input
                                type="text"
                                id="name"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                className={`form-input ${errors.name ? 'error' : ''}`}
                                placeholder="Enter item name"
                            />
                            {errors.name && <span className="error-message">{errors.name}</span>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="code">Item Code</label>
                            <input
                                type="text"
                                id="code"
                                name="code"
                                value={formData.code}
                                onChange={handleChange}
                                className="form-input"
                                placeholder="Optional item code/SKU"
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="description">Description</label>
                        <textarea
                            id="description"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            className="form-textarea"
                            rows="3"
                            placeholder="Item description (optional)"
                        />
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="unit">Unit of Measure *</label>
                            <select
                                id="unit"
                                value={formData.unit?.id || ''}
                                onChange={handleUnitChange}
                                className={`form-select ${errors.unit ? 'error' : ''}`}
                            >
                                <option value="">Select a unit</option>
                                {units.map(unit => (
                                    <option key={unit.id} value={unit.id}>
                                        {unit.name} {unit.short_name && `(${unit.short_name})`}
                                    </option>
                                ))}
                            </select>
                            {errors.unit && <span className="error-message">{errors.unit}</span>}
                        </div>

                        <div className="form-group">
                            <label>Categories</label>
                            <div className="category-chips">
                                {categories.length === 0 ? (
                                    <p className="text-muted">No categories available</p>
                                ) : (
                                    categories.map(category => (
                                        <label key={category.id} className="chip-label">
                                            <input
                                                type="checkbox"
                                                checked={formData.categories.some(c => c.id === category.id)}
                                                onChange={() => handleCategoryToggle(category.id)}
                                            />
                                            <span className="chip">{category.name}</span>
                                        </label>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Pricing */}
                <div className="form-section">
                    <h2 className="section-title">💰 Pricing</h2>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="purchase_price">Purchase Price</label>
                            <input
                                type="number"
                                id="purchase_price"
                                name="purchase_price"
                                value={formData.purchase_price}
                                onChange={handleChange}
                                className="form-input"
                                step="0.01"
                                min="0"
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="sale_price">Sale Price</label>
                            <input
                                type="number"
                                id="sale_price"
                                name="sale_price"
                                value={formData.sale_price}
                                onChange={handleChange}
                                className="form-input"
                                step="0.01"
                                min="0"
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="sale_discount_percentage">Discount %</label>
                            <input
                                type="number"
                                id="sale_discount_percentage"
                                name="sale_discount_percentage"
                                value={formData.sale_discount_percentage}
                                onChange={handleChange}
                                className="form-input"
                                step="0.01"
                                min="0"
                                max="100"
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="sale_discount_amount">Discount Amount</label>
                            <input
                                type="number"
                                id="sale_discount_amount"
                                name="sale_discount_amount"
                                value={formData.sale_discount_amount}
                                onChange={handleChange}
                                className="form-input"
                                step="0.01"
                                min="0"
                            />
                        </div>
                    </div>
                </div>

                {/* Stock Management */}
                <div className="form-section">
                    <h2 className="section-title">📊 Stock Management</h2>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="opening_stock">Opening Stock</label>
                            <input
                                type="number"
                                id="opening_stock"
                                name="opening_stock"
                                value={formData.opening_stock}
                                onChange={handleChange}
                                className="form-input"
                                step="0.01"
                                min="0"
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="min_stock_qty">Minimum Stock Alert Level</label>
                            <input
                                type="number"
                                id="min_stock_qty"
                                name="min_stock_qty"
                                value={formData.min_stock_qty}
                                onChange={handleChange}
                                className="form-input"
                                step="0.01"
                                min="0"
                            />
                        </div>
                    </div>
                </div>

                {/* Options */}
                <div className="form-section">
                    <h2 className="section-title">⚙️ Options</h2>

                    <div className="form-checkboxes">
                        <label className="checkbox-label">
                            <input
                                type="checkbox"
                                name="is_manufacturing"
                                checked={formData.is_manufacturing}
                                onChange={handleChange}
                            />
                            <span>Manufacturing Item</span>
                            <small>This item is produced through manufacturing</small>
                        </label>

                        <label className="checkbox-label">
                            <input
                                type="checkbox"
                                name="is_batch_tracking"
                                checked={formData.is_batch_tracking}
                                onChange={handleChange}
                            />
                            <span>Batch Tracking</span>
                            <small>Track this item by batch numbers</small>
                        </label>
                    </div>
                </div>

                {/* Form Actions */}
                <div className="form-actions">
                    <button
                        type="button"
                        onClick={() => navigate('/items')}
                        className="btn btn-secondary"
                        disabled={loading}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={loading}
                    >
                        {loading ? 'Saving...' : (isEdit ? 'Update Item' : 'Create Item')}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default ItemForm;
