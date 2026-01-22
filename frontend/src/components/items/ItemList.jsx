import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import itemService from '../../services/itemService.js';
import DeleteConfirmationModal from '../commons/DeleteConfirmationModal.jsx';

// MUI Components
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import MuiButton from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Paper from '@mui/material/Paper';
import TableContainer from '@mui/material/TableContainer';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TableBody from '@mui/material/TableBody';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import InputAdornment from '@mui/material/InputAdornment';

// Icons
import InventoryIcon from '@mui/icons-material/Inventory';
import AddIcon from '@mui/icons-material/Add';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DownloadIcon from '@mui/icons-material/Download';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

// Removed import './ItemList.css';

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

        if (stock <= 0) return { label: 'Out of Stock', color: 'error' };
        if (stock <= minStock) return { label: 'Low Stock', color: 'warning' };
        return { label: 'In Stock', color: 'success' };
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
                <CircularProgress />
                <Typography variant="h6" sx={{ ml: 2 }}>Loading items...</Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ p: 3 }}>
            {/* Section Header with CRUD Buttons */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Box>
                    <Typography variant="h4" component="h1" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <InventoryIcon fontSize="large" /> Items
                    </Typography>
                    <Typography variant="body1" color="text.secondary">Manage your inventory items</Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    <MuiButton component="a" href="/items/new" variant="contained" color="primary" startIcon={<AddIcon />}>
                        Add Item
                    </MuiButton>
                    <MuiButton component="a" href="/items/bulk" variant="outlined" color="secondary" startIcon={<UploadFileIcon />}>
                        Bulk Import
                    </MuiButton>
                    <MuiButton variant="outlined" color="secondary" startIcon={<DownloadIcon />}>
                        Export
                    </MuiButton>
                </Box>
            </Box>

            {/* Search Bar */}
            <Box component="form" onSubmit={handleSearch} sx={{ display: 'flex', gap: 1, mb: 3 }}>
                <TextField
                    fullWidth
                    variant="outlined"
                    placeholder="Search by name or code..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon />
                            </InputAdornment>
                        ),
                    }}
                />
                <MuiButton type="submit" variant="contained" color="primary">
                    Search
                </MuiButton>
                <MuiButton
                    type="button"
                    variant="outlined"
                    color="secondary"
                    onClick={() => {
                        setSearchTerm('');
                        fetchItems('');
                    }}
                >
                    Clear
                </MuiButton>
            </Box>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    <strong>Error:</strong> {error}
                </Alert>
            )}

            {items.length === 0 ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: 200, color: 'text.secondary' }}>
                    <Typography variant="h6">No items found</Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>Start by adding your first inventory item</Typography>
                    <MuiButton component="a" href="/items/new" variant="contained" color="primary" sx={{ mt: 2 }}>
                        <AddIcon sx={{ mr: 1 }} /> Add Item
                    </MuiButton>
                </Box>
            ) : (
                <TableContainer component={Paper}>
                    <Table sx={{ minWidth: 650 }} aria-label="item table">
                        <TableHead>
                            <TableRow>
                                <TableCell>Name</TableCell>
                                <TableCell>Code</TableCell>
                                <TableCell>Unit</TableCell>
                                <TableCell>Category</TableCell>
                                <TableCell>Stock</TableCell>
                                <TableCell>Purchase Price</TableCell>
                                <TableCell>Sale Price</TableCell>
                                <TableCell>Status</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {items.map((item) => {
                                const stockStatus = getStockStatus(item);
                                return (
                                    <TableRow key={item.id} hover onClick={() => navigate(`/items/${item.id}`)} sx={{ cursor: 'pointer' }}>
                                        <TableCell>
                                            <Typography variant="body1" component="strong">{item.name}</Typography>
                                            {item.description && <Typography variant="body2" color="text.secondary">{item.description}</Typography>}
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body1">{item.code || '-'}</Typography>
                                        </TableCell>
                                        <TableCell>{item.unit?.name || '-'}</TableCell>
                                        <TableCell onClick={(e) => {
                                            if (item.categories?.length > 2) {
                                                e.stopPropagation();
                                                toggleRowExpansion(item.id);
                                            }
                                        }}>
                                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, alignItems: 'center' }}>
                                                {item.categories && item.categories.length > 0 ? (
                                                    <>
                                                        {item.categories
                                                            .slice(0, expandedRows.has(item.id) ? item.categories.length : 2)
                                                            .map((category, idx) => (
                                                                <Chip key={idx} label={typeof category === 'object' ? category.name : category} size="small" />
                                                            ))}
                                                        {item.categories.length > 2 && (
                                                            <MuiButton size="small" onClick={(e) => {
                                                                e.stopPropagation();
                                                                toggleRowExpansion(item.id);
                                                            }}>
                                                                {expandedRows.has(item.id) ? 'show less' : `+${item.categories.length - 2} more`}
                                                            </MuiButton>
                                                        )}
                                                    </>
                                                ) : (
                                                    <Typography variant="body2">-</Typography>
                                                )}
                                            </Box>
                                        </TableCell>
                                        <TableCell>
                                            <Chip label={parseFloat(item.current_stock || 0).toFixed(2)} color={stockStatus.color} size="small" />
                                        </TableCell>
                                        <TableCell>₹{parseFloat(item.purchase_price || 0).toFixed(2)}</TableCell>
                                        <TableCell>₹{parseFloat(item.sale_price || 0).toFixed(2)}</TableCell>
                                        <TableCell>
                                            <Chip label={stockStatus.label} color={stockStatus.color} size="small" />
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            <Box sx={{ mt: 3, textAlign: 'right' }}>
                <Typography variant="subtitle1">Total Items: {items.length}</Typography>
            </Box>

            {/* Delete Confirmation Modal */}
            <DeleteConfirmationModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                onConfirm={handleDeleteConfirm}
                itemName={selectedItem?.name}
                itemType="item"
            />
        </Box>
    );
}

export default ItemList;