import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import itemService from '../../services/itemService.js';
import unitService from '../../services/unitService.js';
import categoryService from '../../services/categoryService.js';

// MUI Components
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import MuiButton from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Paper from '@mui/material/Paper';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import InputAdornment from '@mui/material/InputAdornment';
import Tooltip from '@mui/material/Tooltip';

// Icons
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

// Removed import './ItemForm.css';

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
        recipe: {
            ingredients: [],
            description: '',
            is_active: true
        }
    });

    const [allItems, setAllItems] = useState([]);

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
            const { units: fetchedUnits, categories: fetchedCategories } = await fetchDropdownData();
            // Then load item data if editing
            if (isEdit) {
                await fetchItem(fetchedUnits, fetchedCategories);
            }
            await fetchAllItems();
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

            // Set default unit for new items (not editing)
            if (!isEdit && fetchedUnits.length > 0) {
                const defaultUnit = fetchedUnits.find(unit => unit.name === 'Unit');
                if (defaultUnit) {
                    setFormData(prev => ({ ...prev, unit: defaultUnit }));
                }
            }

            return { units: fetchedUnits, categories: fetchedCategories };
        } catch (err) {
            console.error('Error fetching dropdown data:', err);
            return { units: [], categories: [] };
        }
    };

    const fetchAllItems = async () => {
        try {
            const data = await itemService.getItems();
            setAllItems(data.results || data);
        } catch (err) {
            console.error('Error fetching all items:', err);
        }
    };

    const fetchItem = async (fetchedUnits, fetchedCategories) => {
        try {
            setLoading(true);
            const data = await itemService.getItem(id);

            // Transform unit ID to unit object
            let unitObject = null;
            if (data.unit) {
                if (typeof data.unit === 'object') {
                    unitObject = data.unit;
                } else {
                    unitObject = fetchedUnits.find(u => u.id === data.unit) || null;
                }
            }

            // Transform category IDs to category objects
            let categoryObjects = [];
            if (data.categories && Array.isArray(data.categories)) {
                categoryObjects = data.categories
                    .map(cat => {
                        if (typeof cat === 'object') {
                            return cat;
                        } else {
                            return fetchedCategories.find(c => c.id === cat);
                        }
                    })
                    .filter(cat => cat !== undefined);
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
                recipe: data.recipe || {
                    ingredients: [],
                    description: '',
                    is_active: true
                }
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
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const handleUnitChange = (e) => {
        const unitId = parseInt(e.target.value);
        const selectedUnit = units.find(u => u.id === unitId);
        setFormData(prev => ({ ...prev, unit: selectedUnit }));
        if (errors.unit) {
            setErrors(prev => ({ ...prev, unit: '' }));
        }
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
                if (category) {
                    return {
                        ...prev,
                        categories: [...prev.categories, category]
                    };
                }
                return prev;
            }
        });
    };

    const handleRecipeIngredientChange = (index, field, value) => {
        setFormData(prev => {
            const newIngredients = [...prev.recipe.ingredients];
            newIngredients[index] = { ...newIngredients[index], [field]: value };
            return {
                ...prev,
                recipe: { ...prev.recipe, ingredients: newIngredients }
            };
        });
    };

    const addRecipeIngredient = () => {
        setFormData(prev => ({
            ...prev,
            recipe: {
                ...prev.recipe,
                ingredients: [...prev.recipe.ingredients, { raw_material: '', quantity_needed: '1' }]
            }
        }));
    };

    const removeRecipeIngredient = (index) => {
        setFormData(prev => ({
            ...prev,
            recipe: {
                ...prev.recipe,
                ingredients: prev.recipe.ingredients.filter((_, i) => i !== index)
            }
        }));
    };

    const totalRecipeCost = useMemo(() => {
        if (!formData.recipe?.ingredients) return 0;
        return formData.recipe.ingredients.reduce((total, ing) => {
            const rawMaterialId = parseInt(ing.raw_material?.id || ing.raw_material);
            const selectedItem = allItems.find(item => item.id === rawMaterialId);
            const price = parseFloat(selectedItem?.purchase_price || 0);
            const quantity = parseFloat(ing.quantity_needed || 0);
            return total + (price * quantity);
        }, 0);
    }, [formData.recipe.ingredients, allItems]);

    useEffect(() => {
        if (formData.is_manufacturing) {
            const formattedCost = totalRecipeCost.toFixed(2);
            if (formData.purchase_price !== formattedCost) {
                setFormData(prev => ({
                    ...prev,
                    purchase_price: formattedCost
                }));
            }
        }
    }, [formData.is_manufacturing, totalRecipeCost, formData.purchase_price]);

    const calculateRecipeCost = () => totalRecipeCost;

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
                unit: formData.unit?.id || null,
                categories: formData.categories
                    .filter(c => c && c.id)
                    .map(c => c.id),
                purchase_price: parseFloat(formData.purchase_price) || 0,
                sale_price: parseFloat(formData.sale_price) || 0,
                sale_discount_percentage: parseFloat(formData.sale_discount_percentage) || 0,
                sale_discount_amount: parseFloat(formData.sale_discount_amount) || 0,
                opening_stock: parseFloat(formData.opening_stock) || 0,
                min_stock_qty: parseFloat(formData.min_stock_qty) || 0,
                is_manufacturing: formData.is_manufacturing,
                is_batch_tracking: formData.is_batch_tracking,
                recipe: formData.is_manufacturing ? {
                    ...formData.recipe,
                    ingredients: formData.recipe.ingredients.map(ing => ({
                        raw_material: parseInt(ing.raw_material.id || ing.raw_material),
                        quantity_needed: parseFloat(ing.quantity_needed)
                    })).filter(ing => ing.raw_material && ing.quantity_needed > 0)
                } : null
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
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
                <CircularProgress />
                <Typography variant="h6" sx={{ ml: 2 }}>Loading item data...</Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ p: 3 }}>
            <Typography variant="h4" component="h1" gutterBottom>
                {isEdit ? '✏️ Edit Item' : '➕ Add New Item'}
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                {isEdit ? 'Update item information' : 'Create a new inventory item'}
            </Typography>

            {submitError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    <strong>Error:</strong> {submitError}
                </Alert>
            )}

            <Paper component="form" onSubmit={handleSubmit} sx={{ p: 3 }}>
                {/* Basic Information */}
                <Box sx={{ mb: 4 }}>
                    <Typography variant="h6" gutterBottom>📋 Basic Information</Typography>
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3, mb: 3 }}>
                        <TextField
                            fullWidth
                            label="Item Name"
                            id="name"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            error={!!errors.name}
                            helperText={errors.name}
                            placeholder="Enter item name"
                            required
                        />

                        <TextField
                            fullWidth
                            label="Item Code"
                            id="code"
                            name="code"
                            value={formData.code}
                            onChange={handleChange}
                            placeholder="Optional item code/SKU"
                        />
                    </Box>

                    <TextField
                        fullWidth
                        label="Description"
                        id="description"
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                        multiline
                        rows={3}
                        placeholder="Item description (optional)"
                        sx={{ mb: 3 }}
                    />

                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3 }}>
                        <FormControl fullWidth error={!!errors.unit}>
                            <InputLabel id="unit-label">Unit of Measure *</InputLabel>
                            <Select
                                labelId="unit-label"
                                id="unit"
                                value={formData.unit?.id || ''}
                                label="Unit of Measure *"
                                onChange={handleUnitChange}
                            >
                                {units.map(unit => (
                                    <MenuItem key={unit.id} value={unit.id}>
                                        {unit.name} {unit.short_name && `(${unit.short_name})`}
                                    </MenuItem>
                                ))}
                            </Select>
                            {errors.unit && <Typography color="error" variant="caption">{errors.unit}</Typography>}
                        </FormControl>

                        <FormControl component="fieldset">
                            <Typography variant="subtitle1" component="legend">Categories</Typography>
                            {categories.length === 0 ? (
                                <Typography variant="body2" color="text.secondary">No categories available</Typography>
                            ) : (
                                <FormGroup row>
                                    {categories.map(category => (
                                        <FormControlLabel
                                            key={category.id}
                                            control={
                                                <Checkbox
                                                    checked={formData.categories.some(c => c.id === category.id)}
                                                    onChange={() => handleCategoryToggle(category.id)}
                                                />
                                            }
                                            label={<Chip label={category.name} size="small" onClick={() => handleCategoryToggle(category.id)} sx={{ cursor: 'pointer' }} />}
                                        />
                                    ))}
                                </FormGroup>
                            )}
                        </FormControl>
                    </Box>
                </Box>

                {/* Pricing */}
                <Box sx={{ mb: 4 }}>
                    <Typography variant="h6" gutterBottom>💰 Pricing</Typography>
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3, mb: 3 }}>
                        <TextField
                            fullWidth
                            label="Purchase Price"
                            id="purchase_price"
                            name="purchase_price"
                            value={formData.purchase_price}
                            onChange={handleChange}
                            type="number"
                            inputProps={{ step: "0.01", min: "0" }}
                            disabled={formData.is_manufacturing}
                            helperText={formData.is_manufacturing ? 'Derived from Recipe' : ''}
                            InputProps={formData.is_manufacturing ? {
                                endAdornment: (
                                    <InputAdornment position="end">
                                        <Tooltip title="This price is calculated from the recipe ingredients">
                                            <InfoOutlinedIcon color="action" />
                                        </Tooltip>
                                    </InputAdornment>
                                ),
                            } : {}}
                        />

                        <TextField
                            fullWidth
                            label="Sale Price"
                            id="sale_price"
                            name="sale_price"
                            value={formData.sale_price}
                            onChange={handleChange}
                            type="number"
                            inputProps={{ step: "0.01", min: "0" }}
                        />
                    </Box>

                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3 }}>
                        <TextField
                            fullWidth
                            label="Discount %"
                            id="sale_discount_percentage"
                            name="sale_discount_percentage"
                            value={formData.sale_discount_percentage}
                            onChange={handleChange}
                            type="number"
                            inputProps={{ step: "0.01", min: "0", max: "100" }}
                        />

                        <TextField
                            fullWidth
                            label="Discount Amount"
                            id="sale_discount_amount"
                            name="sale_discount_amount"
                            value={formData.sale_discount_amount}
                            onChange={handleChange}
                            type="number"
                            inputProps={{ step: "0.01", min: "0" }}
                        />
                    </Box>
                </Box>

                {/* Stock Management */}
                <Box sx={{ mb: 4 }}>
                    <Typography variant="h6" gutterBottom>📊 Stock Management</Typography>
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3 }}>
                        <TextField
                            fullWidth
                            label="Opening Stock"
                            id="opening_stock"
                            name="opening_stock"
                            value={formData.opening_stock}
                            onChange={handleChange}
                            type="number"
                            inputProps={{ step: "0.01", min: "0" }}
                        />

                        <TextField
                            fullWidth
                            label="Minimum Stock Alert Level"
                            id="min_stock_qty"
                            name="min_stock_qty"
                            value={formData.min_stock_qty}
                            onChange={handleChange}
                            type="number"
                            inputProps={{ step: "0.01", min: "0" }}
                        />
                    </Box>
                </Box>

                {/* Options */}
                <Box sx={{ mb: 4 }}>
                    <Typography variant="h6" gutterBottom>⚙️ Options</Typography>
                    <FormGroup>
                        <FormControlLabel
                            control={
                                <Checkbox
                                    checked={formData.is_manufacturing}
                                    onChange={handleChange}
                                    name="is_manufacturing"
                                />
                            }
                            label={
                                <Box>
                                    <Typography variant="body1">Manufacturing Item</Typography>
                                    <Typography variant="body2" color="text.secondary">This item is produced through manufacturing</Typography>
                                </Box>
                            }
                        />
                        <FormControlLabel
                            control={
                                <Checkbox
                                    checked={formData.is_batch_tracking}
                                    onChange={handleChange}
                                    name="is_batch_tracking"
                                />
                            }
                            label={
                                <Box>
                                    <Typography variant="body1">Batch Tracking</Typography>
                                    <Typography variant="body2" color="text.secondary">Track this item by batch numbers</Typography>
                                </Box>
                            }
                        />
                    </FormGroup>
                </Box>

                {/* Recipe Section (Only if manufacturing is enabled) */}
                {formData.is_manufacturing && (
                    <Box sx={{ mb: 4 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                            <Typography variant="h6" gutterBottom>🥣 Manufacturing Recipe</Typography>
                            <MuiButton
                                type="button"
                                onClick={addRecipeIngredient}
                                variant="outlined"
                                color="primary"
                                size="small"
                                startIcon={<AddIcon />}
                            >
                                Add Ingredient
                            </MuiButton>
                        </Box>
                        <Box sx={{ mb: 2, p: 2, bgcolor: 'action.hover', borderRadius: 1, display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Total Manufacturing Cost:</Typography>
                            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>₹{calculateRecipeCost().toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Typography>
                        </Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>Define the raw materials and quantities needed to produce 1 unit of this item.</Typography>

                        {formData.recipe.ingredients.length === 0 ? (
                            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
                                No ingredients added. Click "Add Ingredient" to start defining the recipe.
                            </Typography>
                        ) : (
                            <TableContainer component={Paper} sx={{ mb: 3 }}>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell sx={{ width: '35%' }}>Ingredient Item</TableCell>
                                            <TableCell sx={{ width: '25%' }}>Quantity Needed</TableCell>
                                            <TableCell align="right" sx={{ width: '20%' }}>Purchase Cost</TableCell>
                                            <TableCell align="right" sx={{ width: '10%' }}>Total Cost</TableCell>
                                            <TableCell sx={{ width: '10%' }}></TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {formData.recipe.ingredients.map((ing, index) => {
                                            const rawMaterialId = parseInt(ing.raw_material?.id || ing.raw_material);
                                            const selectedItem = allItems.find(item => item.id === rawMaterialId);
                                            const itemUnit = selectedItem?.unit?.name || selectedItem?.unit || '';
                                            const unitPrice = parseFloat(selectedItem?.purchase_price || 0);
                                            const quantity = parseFloat(ing.quantity_needed || 0);
                                            const subtotal = unitPrice * quantity;

                                            return (
                                                <TableRow key={index}>
                                                    <TableCell>
                                                        <FormControl fullWidth size="small">
                                                            <Select
                                                                value={rawMaterialId || ''}
                                                                onChange={(e) => handleRecipeIngredientChange(index, 'raw_material', e.target.value)}
                                                                displayEmpty
                                                            >
                                                                <MenuItem value=""><em>Select Item</em></MenuItem>
                                                                {allItems
                                                                    .filter(item => item.id !== parseInt(id))
                                                                    .map(item => (
                                                                        <MenuItem key={item.id} value={item.id}>
                                                                            {item.name} {item.code ? `(${item.code})` : ''}
                                                                        </MenuItem>
                                                                    ))}
                                                            </Select>
                                                        </FormControl>
                                                    </TableCell>
                                                    <TableCell>
                                                        <TextField
                                                            fullWidth
                                                            size="small"
                                                            type="number"
                                                            value={ing.quantity_needed}
                                                            onChange={(e) => handleRecipeIngredientChange(index, 'quantity_needed', e.target.value)}
                                                            inputProps={{ step: "0.001", min: "0.001" }}
                                                            InputProps={{
                                                                endAdornment: <InputAdornment position="end">{itemUnit}</InputAdornment>,
                                                            }}
                                                        />
                                                    </TableCell>
                                                    <TableCell align="right">₹{unitPrice.toFixed(2)}</TableCell>
                                                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>₹{subtotal.toFixed(2)}</TableCell>
                                                    <TableCell align="center">
                                                        <IconButton
                                                            onClick={() => removeRecipeIngredient(index)}
                                                            color="error"
                                                            size="small"
                                                            title="Remove Ingredient"
                                                        >
                                                            <DeleteIcon fontSize="small" />
                                                        </IconButton>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        )}

                        <TextField
                            fullWidth
                            label="Recipe Notes / Instructions"
                            id="recipe_description"
                            value={formData.recipe.description || ''}
                            onChange={(e) => setFormData(prev => ({
                                ...prev,
                                recipe: { ...prev.recipe, description: e.target.value }
                            }))}
                            multiline
                            rows={2}
                            placeholder="Additional notes for production..."
                        />
                    </Box>
                )}

                {/* Form Actions */}
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 3 }}>
                    <MuiButton
                        type="button"
                        onClick={() => navigate('/items')}
                        variant="outlined"
                        color="secondary"
                        disabled={loading}
                        startIcon={<CancelIcon />}
                    >
                        Cancel
                    </MuiButton>
                    <MuiButton
                        type="submit"
                        variant="contained"
                        color="primary"
                        disabled={loading}
                        startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                    >
                        {loading ? 'Saving...' : (isEdit ? 'Update Item' : 'Create Item')}
                    </MuiButton>
                </Box>
            </Paper>
        </Box>
    );
}

export default ItemForm;