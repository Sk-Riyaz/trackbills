import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import itemService from '../../services/itemService.js';
import unitService from '../../services/unitService.js';
import categoryService from '../../services/categoryService.js';
import './BulkItemForm.css';

function BulkItemForm() {
    const navigate = useNavigate();

    // Dropdown data
    const [units, setUnits] = useState([]);
    const [categories, setCategories] = useState([]);

    // Load items section
    const [searchTerm, setSearchTerm] = useState('');
    const [availableItems, setAvailableItems] = useState([]);
    const [selectedItemIds, setSelectedItemIds] = useState([]);
    const [loadingItems, setLoadingItems] = useState(false);

    // Form state
    const [items, setItems] = useState([
        createEmptyItem()
    ]);

    // UI state
    const [loading, setLoading] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [results, setResults] = useState(null);
    const [showLoadSection, setShowLoadSection] = useState(true);

    useEffect(() => {
        fetchDropdownData();
    }, []);

    function createEmptyItem() {
        return {
            id: null, // Add ID to track if item is existing
            name: '',
            code: '',
            description: '',
            unit: '',
            categories: [],
            purchase_price: '0',
            sale_price: '0',
            sale_discount_percentage: '0',
            sale_discount_amount: '0',
            opening_stock: '0',
            min_stock_qty: '0',
            is_manufacturing: false,
            is_batch_tracking: false,
        };
    }

    const fetchDropdownData = async () => {
        try {
            const [unitsData, categoriesData] = await Promise.all([
                unitService.getUnits(),
                categoryService.getCategories()
            ]);
            setUnits(unitsData.results || unitsData);
            setCategories(categoriesData.results || categoriesData);
        } catch (err) {
            console.error('Error fetching dropdown data:', err);
        }
    };

    const handleSearchItems = async () => {
        try {
            setLoadingItems(true);
            const data = await itemService.getItems(searchTerm);
            setAvailableItems(data.results || data);
        } catch (err) {
            console.error('Error searching items:', err);
            setSubmitError('Failed to search items');
        } finally {
            setLoadingItems(false);
        }
    };

    const handleItemSelect = (itemId) => {
        if (selectedItemIds.includes(itemId)) {
            setSelectedItemIds(selectedItemIds.filter(id => id !== itemId));
        } else {
            setSelectedItemIds([...selectedItemIds, itemId]);
        }
    };

    const handleSelectAll = () => {
        if (selectedItemIds.length === availableItems.length) {
            setSelectedItemIds([]);
        } else {
            setSelectedItemIds(availableItems.map(item => item.id));
        }
    };

    const handleLoadSelected = async () => {
        if (selectedItemIds.length === 0) {
            setSubmitError('Please select items to load');
            return;
        }

        try {
            setLoadingItems(true);
            // Fetch full item details for each selected item
            const itemPromises = selectedItemIds.map(id => itemService.getItem(id));
            const loadedItems = await Promise.all(itemPromises);

            // Transform loaded items to form format
            const formattedItems = loadedItems.map(item => ({
                id: item.id,
                name: item.name || '',
                code: item.code || '',
                description: item.description || '',
                unit: item.unit?.id?.toString() || '',
                categories: Array.isArray(item.categories)
                    ? item.categories.map(cat => typeof cat === 'object' ? cat.id : cat)
                    : [],
                purchase_price: item.purchase_price?.toString() || '0',
                sale_price: item.sale_price?.toString() || '0',
                sale_discount_percentage: item.sale_discount_percentage?.toString() || '0',
                sale_discount_amount: item.sale_discount_amount?.toString() || '0',
                opening_stock: item.opening_stock?.toString() || '0',
                min_stock_qty: item.min_stock_qty?.toString() || '0',
                is_manufacturing: item.is_manufacturing || false,
                is_batch_tracking: item.is_batch_tracking || false,
            }));

            setItems(formattedItems);
            setShowLoadSection(false);
            setSubmitError('');
        } catch (err) {
            console.error('Error loading items:', err);
            setSubmitError('Failed to load selected items');
        } finally {
            setLoadingItems(false);
        }
    };

    const handleItemChange = (index, field, value) => {
        const newItems = [...items];
        newItems[index][field] = value;
        setItems(newItems);
    };

    const handleCategoryToggle = (index, categoryId) => {
        const newItems = [...items];
        const item = newItems[index];

        if (item.categories.includes(categoryId)) {
            item.categories = item.categories.filter(id => id !== categoryId);
        } else {
            item.categories = [...item.categories, categoryId];
        }

        setItems(newItems);
    };

    const addItem = () => {
        setItems([...items, createEmptyItem()]);
    };

    const removeItem = (index) => {
        if (items.length > 1) {
            const newItems = items.filter((_, i) => i !== index);
            setItems(newItems);
        }
    };

    const duplicateItem = (index) => {
        const newItems = [...items];
        const itemToDuplicate = { ...newItems[index] };
        newItems.splice(index + 1, 0, itemToDuplicate);
        setItems(newItems);
    };

    const validateItems = () => {
        const errors = [];
        items.forEach((item, index) => {
            if (!item.name.trim()) {
                errors.push(`Row ${index + 1}: Item name is required`);
            }
            if (!item.unit) {
                errors.push(`Row ${index + 1}: Unit is required`);
            }
        });

        if (errors.length > 0) {
            setSubmitError(errors.join(', '));
            return false;
        }

        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateItems()) {
            return;
        }

        setLoading(true);
        setSubmitError('');
        setResults(null);

        try {
            // Transform items to API format
            const payload = {
                items: items.map(item => ({
                    name: item.name,
                    code: item.code || null,
                    description: item.description || null,
                    unit: parseInt(item.unit) || null,
                    categories: item.categories.filter(c => c).map(c => parseInt(c)),
                    purchase_price: parseFloat(item.purchase_price) || 0,
                    sale_price: parseFloat(item.sale_price) || 0,
                    sale_discount_percentage: parseFloat(item.sale_discount_percentage) || 0,
                    sale_discount_amount: parseFloat(item.sale_discount_amount) || 0,
                    opening_stock: parseFloat(item.opening_stock) || 0,
                    min_stock_qty: parseFloat(item.min_stock_qty) || 0,
                    is_manufacturing: item.is_manufacturing,
                    is_batch_tracking: item.is_batch_tracking,
                }))
            };

            const result = await itemService.bulkCreateItems(payload);
            setResults(result);

            // If all succeeded, navigate back after a delay
            if (result.failed === 0) {
                setTimeout(() => {
                    navigate('/items');
                }, 2000);
            }
        } catch (err) {
            const errorData = err.response?.data;
            setSubmitError(errorData?.detail || 'Failed to process bulk items');
        } finally {
            setLoading(false);
        }
    };

    const handleClear = () => {
        setItems([createEmptyItem()]);
        setResults(null);
        setSubmitError('');
    };

    return (
        <div className="bulk-item-form-container">
            <div className="form-header">
                <h1>📦 Bulk Create/Update Items</h1>
                <p className="form-subtitle">Add or update multiple inventory items at once</p>
            </div>

            {submitError && (
                <div className="alert alert-error">
                    <strong>Error:</strong> {submitError}
                </div>
            )}

            {results && (
                <div className="alert alert-info">
                    <strong>Results:</strong> Created: {results.created}, Updated: {results.updated}, Failed: {results.failed}
                    {results.failed > 0 && (
                        <div className="error-details">
                            {results.results.filter(r => r.status === 'error').map((r, idx) => (
                                <div key={idx}>Row {r.index + 1}: {JSON.stringify(r.errors)}</div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Load Existing Items Section */}
            {showLoadSection && (
                <div className="load-items-section">
                    <div className="section-header-small">
                        <h3>📂 Load Existing Items for Bulk Edit</h3>
                        <button
                            type="button"
                            onClick={() => setShowLoadSection(false)}
                            className="btn-link"
                        >
                            Skip & Start Fresh
                        </button>
                    </div>

                    <div className="search-section">
                        <div className="search-bar-inline">
                            <input
                                type="text"
                                placeholder="Search items by name or code..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleSearchItems()}
                                className="input-search"
                            />
                            <button
                                type="button"
                                onClick={handleSearchItems}
                                className="btn btn-search"
                                disabled={loadingItems}
                            >
                                {loadingItems ? 'Searching...' : '🔍 Search'}
                            </button>
                        </div>

                        {availableItems.length > 0 && (
                            <div className="items-selection">
                                <div className="selection-header">
                                    <label className="checkbox-label">
                                        <input
                                            type="checkbox"
                                            checked={selectedItemIds.length === availableItems.length && availableItems.length > 0}
                                            onChange={handleSelectAll}
                                        />
                                        <span>Select All ({availableItems.length} items)</span>
                                    </label>
                                    <span className="selected-count">
                                        {selectedItemIds.length} selected
                                    </span>
                                </div>

                                <div className="items-grid">
                                    {availableItems.map(item => (
                                        <label key={item.id} className="item-card">
                                            <input
                                                type="checkbox"
                                                checked={selectedItemIds.includes(item.id)}
                                                onChange={() => handleItemSelect(item.id)}
                                            />
                                            <div className="item-info">
                                                <div className="item-name">{item.name}</div>
                                                {item.code && <div className="item-code">Code: {item.code}</div>}
                                                <div className="item-meta">
                                                    Stock: {item.current_stock || 0} | Price: ₹{item.sale_price || 0}
                                                </div>
                                            </div>
                                        </label>
                                    ))}
                                </div>

                                <div className="load-actions">
                                    <button
                                        type="button"
                                        onClick={handleLoadSelected}
                                        className="btn btn-primary"
                                        disabled={selectedItemIds.length === 0 || loadingItems}
                                    >
                                        {loadingItems ? 'Loading...' : `✓ Load ${selectedItemIds.length} Item${selectedItemIds.length !== 1 ? 's' : ''}`}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            <form onSubmit={handleSubmit} className="bulk-form">

                <div className="table-container">
                    <table className="bulk-table">
                        <thead>
                            <tr>
                                <th className="col-index">#</th>
                                <th className="col-required">Name *</th>
                                <th>Code</th>
                                <th className="col-required">Unit *</th>
                                <th>Categories</th>
                                <th>Purchase Price</th>
                                <th>Sale Price</th>
                                <th>Discount %</th>
                                <th>Opening Stock</th>
                                <th>Min Stock</th>
                                <th>Manufacturing</th>
                                <th>Batch Tracking</th>
                                <th className="col-actions">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item, index) => (
                                <tr key={index}>
                                    <td className="col-index">{index + 1}</td>

                                    <td>
                                        <input
                                            type="text"
                                            value={item.name}
                                            onChange={(e) => handleItemChange(index, 'name', e.target.value)}
                                            placeholder="Item name"
                                            className="input-sm"
                                            required
                                        />
                                    </td>

                                    <td>
                                        <input
                                            type="text"
                                            value={item.code}
                                            onChange={(e) => handleItemChange(index, 'code', e.target.value)}
                                            placeholder="SKU/Code"
                                            className="input-sm"
                                        />
                                    </td>

                                    <td>
                                        <select
                                            value={item.unit}
                                            onChange={(e) => handleItemChange(index, 'unit', e.target.value)}
                                            className="select-sm"
                                            required
                                        >
                                            <option value="">Select</option>
                                            {units.map(unit => (
                                                <option key={unit.id} value={unit.id}>
                                                    {unit.name}
                                                </option>
                                            ))}
                                        </select>
                                    </td>

                                    <td>
                                        <div className="category-select">
                                            <select
                                                multiple
                                                value={item.categories}
                                                onChange={(e) => {
                                                    const selected = Array.from(e.target.selectedOptions, option => parseInt(option.value));
                                                    handleItemChange(index, 'categories', selected);
                                                }}
                                                className="select-sm select-multiple"
                                                size="1"
                                            >
                                                {categories.map(cat => (
                                                    <option key={cat.id} value={cat.id}>
                                                        {cat.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </td>

                                    <td>
                                        <input
                                            type="number"
                                            value={item.purchase_price}
                                            onChange={(e) => handleItemChange(index, 'purchase_price', e.target.value)}
                                            className="input-sm input-number"
                                            step="0.01"
                                            min="0"
                                        />
                                    </td>

                                    <td>
                                        <input
                                            type="number"
                                            value={item.sale_price}
                                            onChange={(e) => handleItemChange(index, 'sale_price', e.target.value)}
                                            className="input-sm input-number"
                                            step="0.01"
                                            min="0"
                                        />
                                    </td>

                                    <td>
                                        <input
                                            type="number"
                                            value={item.sale_discount_percentage}
                                            onChange={(e) => handleItemChange(index, 'sale_discount_percentage', e.target.value)}
                                            className="input-sm input-number"
                                            step="0.01"
                                            min="0"
                                            max="100"
                                        />
                                    </td>

                                    <td>
                                        <input
                                            type="number"
                                            value={item.opening_stock}
                                            onChange={(e) => handleItemChange(index, 'opening_stock', e.target.value)}
                                            className="input-sm input-number"
                                            step="0.01"
                                            min="0"
                                        />
                                    </td>

                                    <td>
                                        <input
                                            type="number"
                                            value={item.min_stock_qty}
                                            onChange={(e) => handleItemChange(index, 'min_stock_qty', e.target.value)}
                                            className="input-sm input-number"
                                            step="0.01"
                                            min="0"
                                        />
                                    </td>

                                    <td className="col-checkbox">
                                        <input
                                            type="checkbox"
                                            checked={item.is_manufacturing}
                                            onChange={(e) => handleItemChange(index, 'is_manufacturing', e.target.checked)}
                                        />
                                    </td>

                                    <td className="col-checkbox">
                                        <input
                                            type="checkbox"
                                            checked={item.is_batch_tracking}
                                            onChange={(e) => handleItemChange(index, 'is_batch_tracking', e.target.checked)}
                                        />
                                    </td>

                                    <td className="col-actions">
                                        <button
                                            type="button"
                                            onClick={() => duplicateItem(index)}
                                            className="btn-icon"
                                            title="Duplicate"
                                        >
                                            📋
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => removeItem(index)}
                                            className="btn-icon btn-danger"
                                            title="Remove"
                                            disabled={items.length === 1}
                                        >
                                            ✕
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="table-actions">
                    <button type="button" onClick={addItem} className="btn btn-secondary">
                        ➕ Add Row
                    </button>
                    {!showLoadSection && (
                        <button type="button" onClick={() => setShowLoadSection(true)} className="btn btn-secondary">
                            📂 Load Items
                        </button>
                    )}
                    <button type="button" onClick={handleClear} className="btn btn-secondary">
                        🗑️ Clear All
                    </button>
                </div>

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
                        {loading ? 'Processing...' : `Save ${items.length} Item${items.length > 1 ? 's' : ''}`}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default BulkItemForm;
