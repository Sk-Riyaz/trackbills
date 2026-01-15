import { useState, useEffect } from 'react';
import categoryService from '../services/categoryService';
import unitService from '../services/unitService';
import DeleteConfirmationModal from './commons/DeleteConfirmationModal.jsx';
import './MasterData.css';

function MasterData() {
    // Categories state
    const [categories, setCategories] = useState([]);
    const [categoryName, setCategoryName] = useState('');
    const [categoryDescription, setCategoryDescription] = useState('');
    const [editingCategory, setEditingCategory] = useState(null);

    // Units state
    const [units, setUnits] = useState([]);
    const [unitName, setUnitName] = useState('');
    const [unitShortName, setUnitShortName] = useState('');
    const [editingUnit, setEditingUnit] = useState(null);

    // Common state
    const [loading, setLoading] = useState(true);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [deleteType, setDeleteType] = useState(''); // 'category' or 'unit'

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [categoriesData, unitsData] = await Promise.all([
                categoryService.getCategories(),
                unitService.getUnits()
            ]);
            setCategories(categoriesData.results || categoriesData);
            setUnits(unitsData.results || unitsData);
        } catch (err) {
            console.error('Error fetching data:', err);
        } finally {
            setLoading(false);
        }
    };

    // Category handlers
    const handleCategorySubmit = async (e) => {
        e.preventDefault();
        try {
            const data = { name: categoryName, description: categoryDescription };
            if (editingCategory) {
                await categoryService.updateCategory(editingCategory.id, data);
            } else {
                await categoryService.createCategory(data);
            }
            setCategoryName('');
            setCategoryDescription('');
            setEditingCategory(null);
            fetchData();
        } catch (err) {
            alert('Error saving category: ' + (err.response?.data?.detail || err.message));
        }
    };

    const handleEditCategory = (category) => {
        setEditingCategory(category);
        setCategoryName(category.name);
        setCategoryDescription(category.description || '');
    };

    const handleCancelCategoryEdit = () => {
        setEditingCategory(null);
        setCategoryName('');
        setCategoryDescription('');
    };

    // Unit handlers
    const handleUnitSubmit = async (e) => {
        e.preventDefault();
        try {
            const data = { name: unitName, short_name: unitShortName };
            if (editingUnit) {
                await unitService.updateUnit(editingUnit.id, data);
            } else {
                await unitService.createUnit(data);
            }
            setUnitName('');
            setUnitShortName('');
            setEditingUnit(null);
            fetchData();
        } catch (err) {
            alert('Error saving unit: ' + (err.response?.data?.detail || err.message));
        }
    };

    const handleEditUnit = (unit) => {
        setEditingUnit(unit);
        setUnitName(unit.name);
        setUnitShortName(unit.short_name || '');
    };

    const handleCancelUnitEdit = () => {
        setEditingUnit(null);
        setUnitName('');
        setUnitShortName('');
    };

    // Delete handlers
    const handleDeleteClick = (item, type) => {
        setItemToDelete(item);
        setDeleteType(type);
        setDeleteModalOpen(true);
    };

    const handleDeleteConfirm = async () => {
        try {
            if (deleteType === 'category') {
                await categoryService.deleteCategory(itemToDelete.id);
            } else {
                await unitService.deleteUnit(itemToDelete.id);
            }
            setDeleteModalOpen(false);
            setItemToDelete(null);
            setDeleteType('');
            fetchData();
        } catch (err) {
            alert(`Failed to delete ${deleteType}: ` + (err.response?.data?.detail || err.message));
        }
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading master data...</p>
            </div>
        );
    }

    return (
        <div className="master-data-container">
            <div className="master-header">
                <h1>📚 Master Data Management</h1>
                <p className="master-subtitle">Manage categories and units for your items</p>
            </div>

            <div className="master-grid">
                {/* Categories Section */}
                <div className="master-section">
                    <div className="section-card">
                        <h2 className="card-title">🏷️ Categories</h2>

                        <form onSubmit={handleCategorySubmit} className="master-form">
                            <div className="form-group">
                                <input
                                    type="text"
                                    value={categoryName}
                                    onChange={(e) => setCategoryName(e.target.value)}
                                    placeholder="Category name"
                                    className="form-input"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <textarea
                                    value={categoryDescription}
                                    onChange={(e) => setCategoryDescription(e.target.value)}
                                    placeholder="Description (optional)"
                                    className="form-textarea"
                                    rows="2"
                                />
                            </div>
                            <div className="form-actions">
                                {editingCategory && (
                                    <button type="button" onClick={handleCancelCategoryEdit} className="btn btn-cancel">
                                        Cancel
                                    </button>
                                )}
                                <button type="submit" className="btn btn-primary">
                                    {editingCategory ? '💾 Update' : '➕ Add Category'}
                                </button>
                            </div>
                        </form>

                        <div className="items-list">
                            {categories.length === 0 ? (
                                <p className="empty-message">No categories yet. Add one above!</p>
                            ) : (
                                categories.map((category) => (
                                    <div key={category.id} className="item-card">
                                        <div className="item-info">
                                            <h4 className="item-name">{category.name}</h4>
                                            {category.description && (
                                                <p className="item-description">{category.description}</p>
                                            )}
                                        </div>
                                        <div className="item-actions">
                                            <button onClick={() => handleEditCategory(category)} className="btn-icon-action btn-edit">
                                                ✏️
                                            </button>
                                            <button onClick={() => handleDeleteClick(category, 'category')} className="btn-icon-action btn-delete">
                                                🗑️
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="section-footer">
                            Total: {categories.length} {categories.length === 1 ? 'category' : 'categories'}
                        </div>
                    </div>
                </div>

                {/* Units Section */}
                <div className="master-section">
                    <div className="section-card">
                        <h2 className="card-title">📏 Units of Measure</h2>

                        <form onSubmit={handleUnitSubmit} className="master-form">
                            <div className="form-group">
                                <input
                                    type="text"
                                    value={unitName}
                                    onChange={(e) => setUnitName(e.target.value)}
                                    placeholder="Unit name (e.g., Kilogram)"
                                    className="form-input"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <input
                                    type="text"
                                    value={unitShortName}
                                    onChange={(e) => setUnitShortName(e.target.value)}
                                    placeholder="Short name (e.g., kg)"
                                    className="form-input"
                                    maxLength="10"
                                />
                            </div>
                            <div className="form-actions">
                                {editingUnit && (
                                    <button type="button" onClick={handleCancelUnitEdit} className="btn btn-cancel">
                                        Cancel
                                    </button>
                                )}
                                <button type="submit" className="btn btn-primary">
                                    {editingUnit ? '💾 Update' : '➕ Add Unit'}
                                </button>
                            </div>
                        </form>

                        <div className="items-list">
                            {units.length === 0 ? (
                                <p className="empty-message">No units yet. Add one above!</p>
                            ) : (
                                units.map((unit) => (
                                    <div key={unit.id} className="item-card">
                                        <div className="item-info">
                                            <h4 className="item-name">
                                                {unit.name}
                                                {unit.short_name && <span className="unit-symbol">({unit.short_name})</span>}
                                            </h4>
                                        </div>
                                        <div className="item-actions">
                                            <button
                                                onClick={() => handleEditUnit(unit)}
                                                className="btn-icon-action btn-edit"
                                                disabled={unit.is_editable === false}
                                                title={unit.is_editable === false ? 'This unit cannot be edited' : 'Edit unit'}
                                            >
                                                ✏️
                                            </button>
                                            <button
                                                onClick={() => handleDeleteClick(unit, 'unit')}
                                                className="btn-icon-action btn-delete"
                                                disabled={unit.is_deletable === false}
                                                title={unit.is_deletable === false ? 'This unit cannot be deleted' : 'Delete unit'}
                                            >
                                                🗑️
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="section-footer">
                            Total: {units.length} {units.length === 1 ? 'unit' : 'units'}
                        </div>
                    </div>
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            <DeleteConfirmationModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                onConfirm={handleDeleteConfirm}
                itemName={itemToDelete?.name}
                itemType={deleteType}
            />
        </div>
    );
}

export default MasterData;
