import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import transactionService from '../../services/transactionService';
import MuiButton from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import TableContainer from '@mui/material/TableContainer';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TableBody from '@mui/material/TableBody';
import CircularProgress from '@mui/material/CircularProgress';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';

// Removed import './TransactionDetail.css';

function TransactionDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [transaction, setTransaction] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchTransaction = async () => {
            try {
                setLoading(true);
                const data = await transactionService.getTransaction(id);
                setTransaction(data);
                setError(null);
            } catch (err) {
                console.error('Error fetching transaction:', err);
                setError('Failed to load transaction details');
            } finally {
                setLoading(false);
            }
        };

        fetchTransaction();
    }, [id]);

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const handleDelete = async () => {
        if (window.confirm('Are you sure you want to delete this transaction? This will reverse stock changes.')) {
            try {
                await transactionService.deleteTransaction(id);
                navigate('/transactions');
            } catch (err) {
                alert('Failed to delete transaction');
            }
        }
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
                <CircularProgress />
                <Typography variant="h6" sx={{ ml: 2 }}>Loading transaction...</Typography>
            </Box>
        );
    }

    if (error) {
        return (
            <Box sx={{ p: 3 }}>
                <Alert severity="error">{error}</Alert>
                <MuiButton variant="contained" onClick={() => navigate('/transactions')} sx={{ mt: 2 }}>
                    Back to List
                </MuiButton>
            </Box>
        );
    }

    if (!transaction) {
        return (
            <Box sx={{ p: 3 }}>
                <Alert severity="warning">Transaction not found</Alert>
                <MuiButton variant="contained" onClick={() => navigate('/transactions')} sx={{ mt: 2 }}>
                    Back to List
                </MuiButton>
            </Box>
        );
    }

    const itemsTotal = transaction.items.reduce((sum, item) => sum + parseFloat(item.amount), 0);

    return (
        <Box sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="h4" component="h1">Transaction: {transaction.transaction_number}</Typography>
                        <Chip
                            label={transaction.transaction_type}
                            color={transaction.transaction_type === 'PURCHASE' ? 'primary' : 'success'}
                            size="small"
                        />
                    </Box>
                    <Typography variant="subtitle2" color="textSecondary">Recorded on {formatDate(transaction.transaction_date)}</Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    <MuiButton variant="outlined" color="secondary" onClick={() => navigate('/transactions')}>
                        Back to List
                    </MuiButton>
                    <MuiButton
                        onClick={() => navigate(`/transactions/${transaction.id}/edit`)}
                        variant="contained"
                        color="primary"
                    >
                        Edit Transaction
                    </MuiButton>
                    <MuiButton onClick={handleDelete} variant="contained" color="error">
                        Delete
                    </MuiButton>
                </Box>
            </Box>

            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 3, mb: 3 }}>
                <Paper elevation={1} sx={{ p: 2 }}>
                    <Typography variant="h6" gutterBottom>Party Information</Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="subtitle2">Name:</Typography>
                        <Typography variant="body1">{transaction.party_name}</Typography>
                    </Box>
                    {transaction.party_gstin && (
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="subtitle2">GSTIN:</Typography>
                            <Typography variant="body1">{transaction.party_gstin}</Typography>
                        </Box>
                    )}
                </Paper>

                <Paper elevation={1} sx={{ p: 2 }}>
                    <Typography variant="h6" gutterBottom>Financial Summary</Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="subtitle2">Subtotal (Items):</Typography>
                        <Typography variant="body1">₹{itemsTotal.toFixed(2)}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="subtitle2">Shipping Charges:</Typography>
                        <Typography variant="body1">₹{parseFloat(transaction.shipping_charges || 0).toFixed(2)}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="subtitle2">Transaction Discount:</Typography>
                        <Typography variant="body1" color="error">- ₹{parseFloat(transaction.txn_discount || 0).toFixed(2)}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2, borderTop: '1px solid', borderColor: 'divider', pt: 1 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Total Amount:</Typography>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>₹{parseFloat(transaction.total_amount).toFixed(2)}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1, p: 1, bgcolor: 'action.selected', borderRadius: 1 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>{transaction.transaction_type === 'PURCHASE' ? 'Amount Paid:' : 'Amount Received:'}</Typography>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>₹{parseFloat(transaction.paid_amount || 0).toFixed(2)}</Typography>
                    </Box>
                </Paper>
            </Box>

            <Paper elevation={1} sx={{ p: 2, mb: 3 }}>
                <Typography variant="h6" gutterBottom>Items</Typography>
                <TableContainer>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell>Item Name</TableCell>
                                <TableCell>Batch</TableCell>
                                <TableCell align="right">Quantity</TableCell>
                                <TableCell align="right">Rate</TableCell>
                                <TableCell align="right">Discount</TableCell>
                                <TableCell align="right">Amount</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {transaction.items.map((item, index) => (
                                <TableRow key={index}>
                                    <TableCell>{item.item_name}</TableCell>
                                    <TableCell>{item.batch_number || '-'}</TableCell>
                                    <TableCell align="right">{item.quantity}</TableCell>
                                    <TableCell align="right">₹{parseFloat(item.txn_item_price).toFixed(2)}</TableCell>
                                    <TableCell align="right">₹{parseFloat(item.txn_item_discount).toFixed(2)}</TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>₹{parseFloat(item.amount).toFixed(2)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>

            {transaction.notes && (
                <Paper elevation={1} sx={{ p: 2 }}>
                    <Typography variant="h6" gutterBottom>Notes / Remarks</Typography>
                    <Typography variant="body2">{transaction.notes}</Typography>
                </Paper>
            )}
        </Box>
    );
}

export default TransactionDetail;