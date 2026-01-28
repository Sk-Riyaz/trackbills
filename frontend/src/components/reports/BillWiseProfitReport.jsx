import { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Paper,
    TextField,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    LinearProgress,
    Modal,
    IconButton,
    Divider,
} from '@mui/material';

import Grid from '@mui/material/Grid';
import FilterListIcon from '@mui/icons-material/FilterList';
import AssessmentIcon from '@mui/icons-material/Assessment';
import CloseIcon from '@mui/icons-material/Close';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import reportService from '../../services/reportService';

const modalStyle = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: '90%',
    maxWidth: 900,
    bgcolor: 'background.paper',
    boxShadow: 24,
    p: 4,
    maxHeight: '90vh',
    overflowY: 'auto',
    borderRadius: 2
};

const BillWiseProfitReport = () => {
    // Default to current month
    const currentDate = new Date();
    const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString().split('T')[0];
    const lastDay = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).toISOString().split('T')[0];

    const [startDate, setStartDate] = useState(firstDay);
    const [endDate, setEndDate] = useState(lastDay);
    const [reportData, setReportData] = useState([]);
    const [loading, setLoading] = useState(false);

    // Modal state
    const [openModal, setOpenModal] = useState(false);
    const [selectedInvoice, setSelectedInvoice] = useState(null);

    const fetchData = async () => {
        setLoading(true);
        try {
            const result = await reportService.getBillWiseProfitLoss(startDate, endDate);
            setReportData(result);
        } catch (error) {
            console.error("Failed to fetch Bill-wise P&L data", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleRowClick = (invoice) => {
        setSelectedInvoice(invoice);
        setOpenModal(true);
    };

    const handleCloseModal = () => {
        setOpenModal(false);
        setSelectedInvoice(null);
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR'
        }).format(amount);
    };

    return (
        <Box sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
                <AssessmentIcon fontSize="large" color="primary" sx={{ mr: 2 }} />
                <Typography variant="h4" component="h1">
                    Bill-wise Profit & Loss
                </Typography>
            </Box>

            <Paper elevation={2} sx={{ p: 3, mb: 4 }}>
                <Grid container spacing={2} alignItems="center">
                    <Grid size={{xs: 12, sm: 4, md: 3}}>
                        <TextField
                            label="Start Date"
                            type="date"
                            fullWidth
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            InputLabelProps={{ shrink: true }}
                            size="small"
                        />
                    </Grid>
                    <Grid size={{xs: 12, sm: 4, md: 3}}>
                        <TextField
                            label="End Date"
                            type="date"
                            fullWidth
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            InputLabelProps={{ shrink: true }}
                            size="small"
                        />
                    </Grid>
                    <Grid size={{xs: 12, sm: 4, md: 2}}>
                        <Button
                            variant="contained"
                            startIcon={<FilterListIcon />}
                            onClick={fetchData}
                            fullWidth
                        >
                            Apply
                        </Button>
                    </Grid>
                </Grid>
            </Paper>

            <Paper sx={{ width: '100%', overflow: 'hidden' }}>
                {loading && <LinearProgress />}
                <TableContainer sx={{ maxHeight: 600 }}>
                    <Table stickyHeader aria-label="sticky table">
                        <TableHead>
                            <TableRow>
                                <TableCell>Invoice Date</TableCell>
                                <TableCell>Invoice No</TableCell>
                                <TableCell>Party Name</TableCell>
                                <TableCell align="right">Sale Amount</TableCell>
                                <TableCell align="right">Profit/Loss (Gross)</TableCell>
                                <TableCell align="right">Action</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {reportData.length > 0 ? (
                                reportData.map((row) => (
                                    <TableRow
                                        hover
                                        role="checkbox"
                                        tabIndex={-1}
                                        key={row.id}
                                        onClick={() => handleRowClick(row)}
                                        sx={{ cursor: 'pointer' }}
                                    >
                                        <TableCell>{row.invoice_date}</TableCell>
                                        <TableCell>{row.invoice_number}</TableCell>
                                        <TableCell>{row.party_name}</TableCell>
                                        <TableCell align="right">{formatCurrency(row.sale_amount)}</TableCell>
                                        <TableCell
                                            align="right"
                                            sx={{
                                                fontWeight: 'bold',
                                                color: row.gross_profit >= 0 ? 'success.main' : 'error.main'
                                            }}
                                        >
                                            {formatCurrency(row.gross_profit)}
                                        </TableCell>
                                        <TableCell align="right">
                                            <IconButton size="small" color="primary">
                                                <ArrowForwardIcon />
                                            </IconButton>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                                        {!loading && "No invoices found for this period."}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>

            {/* Invoice Detail Modal */}
            <Modal
                open={openModal}
                onClose={handleCloseModal}
                aria-labelledby="invoice-profit-modal"
            >
                <Box sx={modalStyle}>
                    {selectedInvoice && (
                        <>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                                <Typography variant="h5" component="h2">
                                    Invoice Profit Breakdown: {selectedInvoice.invoice_number}
                                </Typography>
                                <IconButton onClick={handleCloseModal}>
                                    <CloseIcon />
                                </IconButton>
                            </Box>

                            <Divider sx={{ mb: 2 }} />

                            <TableContainer component={Paper} elevation={0} variant="outlined" sx={{ mb: 3, maxHeight: 400 }}>
                                <Table size="small" stickyHeader>
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Item Name</TableCell>
                                            <TableCell align="right">Quantity</TableCell>
                                            <TableCell align="right">Purchase Price</TableCell>
                                            <TableCell align="right">Sale Price</TableCell>
                                            <TableCell align="right">Total Cost</TableCell>
                                            <TableCell align="right">Profit/Loss</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {selectedInvoice.items.map((item, index) => (
                                            <TableRow key={index}>
                                                <TableCell>{item.item_name}</TableCell>
                                                <TableCell align="right">{item.quantity}</TableCell>
                                                <TableCell align="right">{formatCurrency(item.purchase_price)}</TableCell>
                                                <TableCell align="right">{formatCurrency(item.sale_price)}</TableCell>
                                                <TableCell align="right">{formatCurrency(item.total_cost)}</TableCell>
                                                <TableCell
                                                    align="right"
                                                    sx={{
                                                        fontWeight: 'bold',
                                                        color: item.profit >= 0 ? 'success.main' : 'error.main'
                                                    }}
                                                >
                                                    {formatCurrency(item.profit)}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>

                            <Box sx={{ bgcolor: 'grey.50', p: 2, borderRadius: 1 }}>
                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <Typography variant="body1">Total Sale Amount:</Typography>
                                        <Typography variant="body1" fontWeight="bold">
                                            {formatCurrency(selectedInvoice.summary.total_sale_amount)}
                                        </Typography>
                                    </Box>

                                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <Typography variant="body1">Total Purchase Amount:</Typography>
                                        <Typography variant="body1" fontWeight="bold" color="text.secondary">
                                            {formatCurrency(selectedInvoice.summary.total_purchase_amount)}
                                        </Typography>
                                    </Box>

                                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <Typography variant="h6">Profit/Loss (Gross):</Typography>
                                        <Typography variant="h6" color={selectedInvoice.summary.gross_profit >= 0 ? 'success.main' : 'error.main'}>
                                            {formatCurrency(selectedInvoice.summary.gross_profit)}
                                        </Typography>
                                    </Box>

                                    <Divider />

                                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <Typography variant="body1">Shipping Charges:</Typography>
                                        <Typography variant="body1">
                                            {formatCurrency(selectedInvoice.summary.shipping_charges)}
                                        </Typography>
                                    </Box>

                                    <Divider />

                                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <Typography variant="h5" color="primary">Net Profit:</Typography>
                                        <Typography variant="h5" color="primary" fontWeight="bold">
                                            {formatCurrency(selectedInvoice.summary.net_profit)}
                                        </Typography>
                                    </Box>
                                </Box>
                            </Box>
                        </>
                    )}
                </Box>
            </Modal>
        </Box>
    );
};

export default BillWiseProfitReport;
