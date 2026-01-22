import { useState, useEffect } from 'react';
import categoryService from '../services/categoryService';
import unitService from '../services/unitService';
import DeleteConfirmationModal from './commons/DeleteConfirmationModal.jsx';

// MUI Components
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import MuiButton from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';

// Icons
import CategoryIcon from '@mui/icons-material/Category';
import StraightenIcon from '@mui/icons-material/Straighten';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';

// Removed import './MasterData.css';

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
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
                <CircularProgress />
                <Typography variant="h6" sx={{ ml: 2 }}>Loading master data...</Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ p: 3 }}>
            <Typography variant="h4" component="h1" gutterBottom>
                📚 Master Data Management
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
                Manage categories and units for your items
            </Typography>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 4 }}>
                {/* Categories Section */}
                <Paper elevation={2} sx={{ p: 3 }}>
                    <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CategoryIcon /> Categories
                    </Typography>
                    <Divider sx={{ my: 2 }} />

                    <Box component="form" onSubmit={handleCategorySubmit} sx={{ mb: 3 }}>
                        <TextField
                            fullWidth
                            label="Category name"
                            value={categoryName}
                            onChange={(e) => setCategoryName(e.target.value)}
                            placeholder="Enter category name"
                            required
                            sx={{ mb: 2 }}
                        />
                        <TextField
                            fullWidth
                            label="Description (optional)"
                            value={categoryDescription}
                            onChange={(e) => setCategoryDescription(e.target.value)}
                            placeholder="Category description (optional)"
                            multiline
                            rows={2}
                            sx={{ mb: 2 }}
                        />
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                            {editingCategory && (
                                <MuiButton type="button" onClick={handleCancelCategoryEdit} variant="outlined" color="secondary">
                                    Cancel
                                </MuiButton>
                            )}
                            <MuiButton type="submit" variant="contained" color="primary" startIcon={editingCategory ? <SaveIcon /> : <AddIcon />}>
                                {editingCategory ? 'Update' : 'Add Category'}
                            </MuiButton>
                        </Box>
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    <Box>
                        <Typography variant="h6" gutterBottom>Existing Categories</Typography>
                        {categories.length === 0 ? (
                            <Typography variant="body2" color="text.secondary">No categories yet. Add one above!</Typography>
                        ) : (
                            <TableContainer>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Name</TableCell>
                                            <TableCell>Description</TableCell>
                                            <TableCell align="right">Actions</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {categories.map((category) => (
                                            <TableRow key={category.id}>
                                                <TableCell>
                                                    <Typography variant="body1" sx={{ fontWeight: 'bold' }}>{category.name}</Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="body2" color="text.secondary">{category.description || '-'}</Typography>
                                                </TableCell>
                                                <TableCell align="right">
                                                    <IconButton onClick={() => handleEditCategory(category)} color="info" size="small">
                                                        <EditIcon fontSize="small" />
                                                    </IconButton>
                                                    <IconButton onClick={() => handleDeleteClick(category, 'category')} color="error" size="small">
                                                        <DeleteIcon fontSize="small" />
                                                    </IconButton>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        )}
                    </Box>
                </Paper>

                {/* Units Section */}
                <Paper elevation={2} sx={{ p: 3 }}>
                    <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <StraightenIcon /> Units of Measure
                    </Typography>
                    <Divider sx={{ my: 2 }} />

                    <Box component="form" onSubmit={handleUnitSubmit} sx={{ mb: 3 }}>
                        <TextField
                            fullWidth
                            label="Unit name"
                            value={unitName}
                            onChange={(e) => setUnitName(e.target.value)}
                            placeholder="Unit name (e.g., Kilogram)"
                            required
                            sx={{ mb: 2 }}
                        />
                        <TextField
                            fullWidth
                            label="Short name (optional)"
                            value={unitShortName}
                            onChange={(e) => setUnitShortName(e.target.value)}
                            placeholder="Short name (e.g., kg)"
                            inputProps={{ maxLength: 10 }}
                            sx={{ mb: 2 }}
                        />
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                            {editingUnit && (
                                <MuiButton type="button" onClick={handleCancelUnitEdit} variant="outlined" color="secondary">
                                    Cancel
                                </MuiButton>
                            )}
                            <MuiButton type="submit" variant="contained" color="primary" startIcon={editingUnit ? <SaveIcon /> : <AddIcon />}>
                                {editingUnit ? 'Update' : 'Add Unit'}
                            </MuiButton>
                        </Box>
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    <Box>
                        <Typography variant="h6" gutterBottom>Existing Units</Typography>
                        {units.length === 0 ? (
                            <Typography variant="body2" color="text.secondary">No units yet. Add one above!</Typography>
                        ) : (
                            <TableContainer>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Name</TableCell>
                                            <TableCell>Short Name</TableCell>
                                            <TableCell align="right">Actions</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {units.map((unit) => (
                                            <TableRow key={unit.id}>
                                                <TableCell>
                                                    <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                                                        {unit.name}
                                                    </Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="body2" color="text.secondary">{unit.short_name || '-'}</Typography>
                                                </TableCell>
                                                <TableCell align="right">
                                                    <IconButton
                                                        onClick={() => handleEditUnit(unit)}
                                                        color="info"
                                                        size="small"
                                                        disabled={unit.is_editable === false}
                                                        title={unit.is_editable === false ? 'This unit cannot be edited' : 'Edit unit'}
                                                    >
                                                        <EditIcon fontSize="small" />
                                                    </IconButton>
                                                    <IconButton
                                                        onClick={() => handleDeleteClick(unit, 'unit')}
                                                        color="error"
                                                        size="small"
                                                        disabled={unit.is_deletable === false}
                                                        title={unit.is_deletable === false ? 'This unit cannot be deleted' : 'Delete unit'}
                                                    >
                                                        <DeleteIcon fontSize="small" />
                                                    </IconButton>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        )}
                    </Box>
                </Paper>
            </Box>

            {/* Delete Confirmation Modal */}
            <DeleteConfirmationModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                onConfirm={handleDeleteConfirm}
                itemName={itemToDelete?.name}
                itemType={deleteType}
            />
        </Box>
    );
}

export default MasterData;