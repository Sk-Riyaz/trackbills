import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
import TableContainer from '@mui/material/TableContainer';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TableBody from '@mui/material/TableBody';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import ListItemText from '@mui/material/ListItemText';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import CancelIcon from '@mui/icons-material/Cancel';
import InputAdornment from '@mui/material/InputAdornment';

// Icons
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import DoneIcon from '@mui/icons-material/Done';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';

// Removed import './BulkItemForm.css';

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

    function createEmptyItem(defaultUnit = '') {
        return {
            id: null, // Add ID to track if item is existing
            name: '',
            code: '',
            description: '',
            unit: defaultUnit,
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
            const fetchedUnits = unitsData.results || unitsData;
            const fetchedCategories = categoriesData.results || categoriesData;

            setUnits(fetchedUnits);
            setCategories(fetchedCategories);

            // Set default unit for initial empty item
            if (fetchedUnits.length > 0 && items.length === 1 && !items[0].name) {
                const defaultUnitId = fetchedUnits.find(unit => unit.name === 'Unit')?.id;
                setItems([createEmptyItem(defaultUnitId)]);
            }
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
                unit: item.unit?.id || '',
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
        const defaultUnit = units.length > 0 ? units[0].id : '';
        setItems([...items, createEmptyItem(defaultUnit)]);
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
        <Box sx={{ p: 3 }}>
            <Typography variant="h4" component="h1" gutterBottom>
                📦 Bulk Create/Update Items
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                Add or update multiple inventory items at once
            </Typography>

            {submitError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    <strong>Error:</strong> {submitError}
                </Alert>
            )}

            {results && (
                <Alert severity={results.failed === 0 ? 'success' : results.created + results.updated > 0 ? 'warning' : 'error'} sx={{ mb: 2 }}>
                    <strong>Results:</strong> Created: {results.created}, Updated: {results.updated}, Failed: {results.failed}
                    {results.failed > 0 && (
                        <Box component="ul" sx={{ mt: 1, pl: 2 }}>
                            {results.results.filter(r => r.status === 'error').map((r, idx) => (
                                <Typography component="li" variant="body2" key={idx}>Row {r.index + 1}: {JSON.stringify(r.errors)}</Typography>
                            ))}
                        </Box>
                    )}
                </Alert>
            )}

            {/* Load Existing Items Section */}
            {showLoadSection && (
                <Paper elevation={2} sx={{ p: 3, mb: 4 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                        <Typography variant="h6">📂 Load Existing Items for Bulk Edit</Typography>
                        <MuiButton onClick={() => setShowLoadSection(false)} variant="text" size="small">
                            Skip & Start Fresh
                        </MuiButton>
                    </Box>

                    <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                        <TextField
                            fullWidth
                            variant="outlined"
                            size="small"
                            placeholder="Search items by name or code..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSearchItems()}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon />
                                    </InputAdornment>
                                ),
                            }}
                        />
                        <MuiButton
                            type="button"
                            onClick={handleSearchItems}
                            variant="contained"
                            color="primary"
                            disabled={loadingItems}
                            startIcon={loadingItems ? <CircularProgress size={20} color="inherit" /> : <SearchIcon />}
                        >
                            Search
                        </MuiButton>
                    </Box>

                    {availableItems.length > 0 && (
                        <Box sx={{ mt: 2 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                                <FormControlLabel
                                    control={
                                        <Checkbox
                                            checked={selectedItemIds.length === availableItems.length && availableItems.length > 0}
                                            onChange={handleSelectAll}
                                        />
                                    }
                                    label={`Select All (${availableItems.length} items)`}
                                />
                                <Typography variant="subtitle2">{selectedItemIds.length} selected</Typography>
                            </Box>

                            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 2, maxHeight: 300, overflowY: 'auto', p: 1, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                                {availableItems.map(item => (
                                    <Paper
                                        key={item.id}
                                        elevation={1}
                                        sx={{
                                            p: 2,
                                            display: 'flex',
                                            alignItems: 'center',
                                            cursor: 'pointer',
                                            bgcolor: selectedItemIds.includes(item.id) ? 'primary.light' : 'background.paper',
                                            '&:hover': { bgcolor: selectedItemIds.includes(item.id) ? 'primary.light' : 'action.hover' },
                                        }}
                                        onClick={() => handleItemSelect(item.id)}
                                    >
                                        <Checkbox
                                            checked={selectedItemIds.includes(item.id)}
                                            onChange={() => handleItemSelect(item.id)}
                                            sx={{ mr: 1 }}
                                        />
                                        <Box>
                                            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>{item.name}</Typography>
                                            {item.code && <Typography variant="body2" color="text.secondary">Code: {item.code}</Typography>}
                                            <Typography variant="body2" color="text.secondary">
                                                Stock: {item.current_stock || 0} | Price: ₹{item.sale_price || 0}
                                            </Typography>
                                        </Box>
                                    </Paper>
                                ))}
                            </Box>

                            <Box sx={{ mt: 2, textAlign: 'right' }}>
                                <MuiButton
                                    type="button"
                                    onClick={handleLoadSelected}
                                    variant="contained"
                                    color="primary"
                                    disabled={selectedItemIds.length === 0 || loadingItems}
                                    startIcon={loadingItems ? <CircularProgress size={20} color="inherit" /> : <DoneIcon />}
                                >
                                    Load {selectedItemIds.length} Item{selectedItemIds.length !== 1 ? 's' : ''}
                                </MuiButton>
                            </Box>
                        </Box>
                    )}
                </Paper>
            )}

            <Paper component="form" onSubmit={handleSubmit} sx={{ p: 3 }}>
                <TableContainer sx={{ mb: 2 }}>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell sx={{ width: '3%' }}>#</TableCell>
                                <TableCell sx={{ width: '15%' }}>Name *</TableCell>
                                <TableCell sx={{ width: '10%' }}>Code</TableCell>
                                <TableCell sx={{ width: '10%' }}>Unit *</TableCell>
                                <TableCell sx={{ width: '15%' }}>Categories</TableCell>
                                <TableCell sx={{ width: '10%' }}>Purchase Price</TableCell>
                                <TableCell sx={{ width: '10%' }}>Sale Price</TableCell>
                                <TableCell sx={{ width: '7%' }}>Discount %</TableCell>
                                <TableCell sx={{ width: '10%' }}>Opening Stock</TableCell>
                                <TableCell sx={{ width: '10%' }}>Min Stock</TableCell>
                                <TableCell sx={{ width: '5%' }}>Mfg</TableCell>
                                <TableCell sx={{ width: '5%' }}>Batch</TableCell>
                                <TableCell sx={{ width: '8%' }}>Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {items.map((item, index) => (
                                <TableRow key={index}>
                                    <TableCell>{index + 1}</TableCell>
                                    <TableCell>
                                        <TextField
                                            fullWidth
                                            variant="outlined"
                                            size="small"
                                            value={item.name}
                                            onChange={(e) => handleItemChange(index, 'name', e.target.value)}
                                            placeholder="Item name"
                                            required
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <TextField
                                            fullWidth
                                            variant="outlined"
                                            size="small"
                                            value={item.code}
                                            onChange={(e) => handleItemChange(index, 'code', e.target.value)}
                                            placeholder="SKU/Code"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <FormControl fullWidth size="small">
                                            <Select
                                                value={item.unit}
                                                onChange={(e) => handleItemChange(index, 'unit', e.target.value)}
                                                displayEmpty
                                            >

                                                {units.map(unit => (
                                                    <MenuItem key={unit.id} value={unit.id}>
                                                        {unit.name}
                                                    </MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>
                                    </TableCell>
                                    <TableCell>
                                        <FormControl fullWidth size="small">
                                            <Select
                                                multiple
                                                value={item.categories}
                                                onChange={(e) => {
                                                    const selected = Array.from(e.target.value, val => parseInt(val));
                                                    handleItemChange(index, 'categories', selected);
                                                }}
                                                renderValue={(selected) => (
                                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                                        {selected.map((value) => {
                                                            const category = categories.find(cat => cat.id === value);
                                                            return (
                                                                <Chip key={value} label={category ? category.name : value} size="small" />
                                                            );
                                                        })}
                                                    </Box>
                                                )}
                                                displayEmpty
                                            >
                                                <MenuItem disabled value=""><em>Select Categories</em></MenuItem>
                                                {categories.map(cat => (
                                                    <MenuItem key={cat.id} value={cat.id}>
                                                        <Checkbox checked={item.categories.includes(cat.id)} />
                                                        <ListItemText primary={cat.name} />
                                                    </MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>
                                    </TableCell>
                                    <TableCell>
                                        <TextField
                                            fullWidth
                                            variant="outlined"
                                            size="small"
                                            type="number"
                                            value={item.purchase_price}
                                            onChange={(e) => handleItemChange(index, 'purchase_price', e.target.value)}
                                            inputProps={{ step: "0.01", min: "0" }}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <TextField
                                            fullWidth
                                            variant="outlined"
                                            size="small"
                                            type="number"
                                            value={item.sale_price}
                                            onChange={(e) => handleItemChange(index, 'sale_price', e.target.value)}
                                            inputProps={{ step: "0.01", min: "0" }}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <TextField
                                            fullWidth
                                            variant="outlined"
                                            size="small"
                                            type="number"
                                            value={item.sale_discount_percentage}
                                            onChange={(e) => handleItemChange(index, 'sale_discount_percentage', e.target.value)}
                                            inputProps={{ step: "0.01", min: "0", max: "100" }}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <TextField
                                            fullWidth
                                            variant="outlined"
                                            size="small"
                                            type="number"
                                            value={item.opening_stock}
                                            onChange={(e) => handleItemChange(index, 'opening_stock', e.target.value)}
                                            inputProps={{ step: "0.01", min: "0" }}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <TextField
                                            fullWidth
                                            variant="outlined"
                                            size="small"
                                            type="number"
                                            value={item.min_stock_qty}
                                            onChange={(e) => handleItemChange(index, 'min_stock_qty', e.target.value)}
                                            inputProps={{ step: "0.01", min: "0" }}
                                        />
                                    </TableCell>
                                    <TableCell align="center">
                                        <Checkbox
                                            checked={item.is_manufacturing}
                                            onChange={(e) => handleItemChange(index, 'is_manufacturing', e.target.checked)}
                                        />
                                    </TableCell>
                                    <TableCell align="center">
                                        <Checkbox
                                            checked={item.is_batch_tracking}
                                            onChange={(e) => handleItemChange(index, 'is_batch_tracking', e.target.checked)}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <IconButton onClick={() => duplicateItem(index)} color="primary" size="small" title="Duplicate">
                                            <ContentCopyIcon fontSize="small" />
                                        </IconButton>
                                        <IconButton
                                            onClick={() => removeItem(index)}
                                            color="error"
                                            size="small"
                                            title="Remove"
                                            disabled={items.length === 1}
                                        >
                                            <DeleteIcon fontSize="small" />
                                        </IconButton>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                    <MuiButton type="button" onClick={addItem} variant="outlined" startIcon={<AddIcon />}>
                        Add Row
                    </MuiButton>
                    {!showLoadSection && (
                        <MuiButton type="button" onClick={() => setShowLoadSection(true)} variant="outlined" startIcon={<FolderOpenIcon />}>
                            Load Items
                        </MuiButton>
                    )}
                    <MuiButton type="button" onClick={handleClear} variant="outlined" color="error" startIcon={<DeleteIcon />}>
                        Clear All
                    </MuiButton>
                </Box>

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
                        startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <DoneIcon />}
                    >
                        {loading ? 'Processing...' : `Save ${items.length} Item${items.length > 1 ? 's' : ''}`}
                    </MuiButton>
                </Box>
            </Paper>
        </Box>
    );
}

BulkItemForm.propTypes = {
    // No explicit props, as it's a page component, but keep for consistency if it were to receive props.
};

export default BulkItemForm;