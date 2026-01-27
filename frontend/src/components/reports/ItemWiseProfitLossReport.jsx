import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box,
    Typography,
    Paper,
    Grid,
    TextField,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    LinearProgress,
    Tooltip
} from '@mui/material';
import FilterListIcon from '@mui/icons-material/FilterList';
import AssessmentIcon from '@mui/icons-material/Assessment';
import InfoIcon from '@mui/icons-material/Info';
import reportService from '../../services/reportService';

const ItemWiseProfitLossReport = () => {
    const navigate = useNavigate();

    // Default to current month
    const currentDate = new Date();
    const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString().split('T')[0];
    const lastDay = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).toISOString().split('T')[0];

    const [startDate, setStartDate] = useState(firstDay);
    const [endDate, setEndDate] = useState(lastDay);
    const [reportData, setReportData] = useState([]);
    const [loading, setLoading] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const result = await reportService.getItemWiseProfitLoss(startDate, endDate);
            setReportData(result);
        } catch (error) {
            console.error("Failed to fetch Item P&L data", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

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
                    Item-wise Profit & Loss
                </Typography>
            </Box>

            <Paper elevation={2} sx={{ p: 3, mb: 4 }}>
                <Grid container spacing={2} alignItems="center">
                    <Grid item xs={12} sm={4} md={3}>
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
                    <Grid item xs={12} sm={4} md={3}>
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
                    <Grid item xs={12} sm={4} md={2}>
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
                                <TableCell>Item Name</TableCell>
                                <TableCell align="right">Qty Sold</TableCell>
                                <TableCell align="right">
                                    Revenue
                                    <Tooltip title="Total Sales Amount">
                                        <InfoIcon fontSize="small" sx={{ ml: 0.5, verticalAlign: 'middle', color: 'text.secondary', fontSize: 16 }} />
                                    </Tooltip>
                                </TableCell>
                                <TableCell align="right">
                                    Est. Cost
                                    <Tooltip title="Based on Batch Purchase Price or Item Average Cost">
                                        <InfoIcon fontSize="small" sx={{ ml: 0.5, verticalAlign: 'middle', color: 'text.secondary', fontSize: 16 }} />
                                    </Tooltip>
                                </TableCell>
                                <TableCell align="right">Gross Profit</TableCell>
                                <TableCell align="right">Margin %</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {reportData.length > 0 ? (
                                reportData.map((row) => (
                                    <TableRow
                                        hover
                                        role="checkbox"
                                        tabIndex={-1}
                                        key={row.item_id}
                                        onClick={() => navigate(`/items/${row.item_id}`)}
                                        sx={{ cursor: 'pointer' }}
                                    >
                                        <TableCell component="th" scope="row" sx={{ fontWeight: 500 }}>
                                            {row.item_name}
                                        </TableCell>
                                        <TableCell align="right">{row.quantity_sold}</TableCell>
                                        <TableCell align="right" sx={{ color: 'success.main' }}>
                                            {formatCurrency(row.total_sales)}
                                        </TableCell>
                                        <TableCell align="right" sx={{ color: 'text.secondary' }}>
                                            {formatCurrency(row.total_cost)}
                                        </TableCell>
                                        <TableCell
                                            align="right"
                                            sx={{
                                                fontWeight: 'bold',
                                                color: row.gross_profit >= 0 ? 'primary.main' : 'error.main'
                                            }}
                                        >
                                            {formatCurrency(row.gross_profit)}
                                        </TableCell>
                                        <TableCell
                                            align="right"
                                            sx={{
                                                color: row.margin_percentage >= 0 ? 'success.dark' : 'error.main'
                                            }}
                                        >
                                            {row.margin_percentage}%
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                                        {!loading && "No sales data found for this period."}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>
        </Box>
    );
};

export default ItemWiseProfitLossReport;
