import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import transactionService from '../../services/transactionService';
import MuiButton from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import TableContainer from '@mui/material/TableContainer';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TableBody from '@mui/material/TableBody';

// Removed import './TransactionList.css';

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
            setItemTransactions(data.results || data);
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
        <Box sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Box>
                    <Typography variant="h4" component="h1" gutterBottom>💰 Transactions</Typography>
                    <Typography variant="body1">Track all your purchases and sales record</Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    <MuiButton
                        onClick={() => navigate('/transactions/purchases/new?type=purchase')}
                        variant="contained"
                        color="primary"
                        startIcon={<span>📥</span>}
                    >
                        Add Purchase
                    </MuiButton>
                    <MuiButton
                        onClick={() => navigate('/transactions/sales/new?type=sale')}
                        variant="contained"
                        color="success"
                        startIcon={<span>📤</span>}
                    >
                        Add Sale
                    </MuiButton>
                </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
                <TextField
                    fullWidth
                    label="Search by number or party..."
                    variant="outlined"
                    value={filter.search}
                    onChange={(e) => setFilter({ ...filter, search: e.target.value })}
                />
                <FormControl variant="outlined" sx={{ minWidth: 120 }}>
                    <InputLabel>Type</InputLabel>
                    <Select
                        value={filter.type}
                        onChange={(e) => setFilter({ ...filter, type: e.target.value })}
                        label="Type"
                    >
                        <MenuItem value=""><em>All Types</em></MenuItem>
                        <MenuItem value="PURCHASE">Purchases</MenuItem>
                        <MenuItem value="SALE">Sales</MenuItem>
                    </Select>
                </FormControl>
            </Box>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200 }}>
                    <CircularProgress />
                    <Typography variant="h6" sx={{ ml: 2 }}>Loading transactions...</Typography>
                </Box>
            ) : error ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: 200, color: 'error.main' }}>
                    <Typography variant="h6">{error}</Typography>
                    <MuiButton onClick={fetchTransactions} variant="outlined" color="error" sx={{ mt: 2 }}>Retry</MuiButton>
                </Box>
            ) : transactions.length === 0 ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: 200, color: 'text.secondary' }}>
                    <Typography variant="h6">No transactions found</Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>Try adjusting your filters or add a new transaction</Typography>
                </Box>
            ) : (
                <TableContainer component={Paper}>
                    <Table sx={{ minWidth: 650 }} aria-label="transaction table">
                        <TableHead>
                            <TableRow>
                                <TableCell>Date</TableCell>
                                <TableCell>Number</TableCell>
                                <TableCell>Party</TableCell>
                                <TableCell>Type</TableCell>
                                <TableCell align="right">Total</TableCell>
                                <TableCell align="right">Paid</TableCell>
                                <TableCell>Items</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {transactions.map(t => (
                                <TableRow
                                    key={t.id}
                                    hover
                                    onClick={() => navigate(`/transactions/${t.id}`)}
                                    sx={{ cursor: 'pointer' }}
                                >
                                    <TableCell>{formatDate(t.transaction_date)}</TableCell>
                                    <TableCell sx={{ fontWeight: 'bold' }}>{t.transaction_number}</TableCell>
                                    <TableCell>{t.party_name}</TableCell>
                                    <TableCell>
                                        <MuiButton
                                            variant="contained"
                                            size="small"
                                            color={t.transaction_type === 'PURCHASE' ? 'primary' : 'success'}
                                            disableElevation
                                        >
                                            {t.transaction_type}
                                        </MuiButton>
                                    </TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>₹{parseFloat(t.total_amount).toFixed(2)}</TableCell>
                                    <TableCell align="right">₹{parseFloat(t.paid_amount || 0).toFixed(2)}</TableCell>
                                    <TableCell>{t.item_count} items</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}
        </Box>
    );
}

export default TransactionList;