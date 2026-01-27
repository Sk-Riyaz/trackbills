import { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Card,
    CardContent,
    Grid,
    TextField,
    Button,
    CircularProgress,
    Paper,
    Divider,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    List,
    ListItem,
    ListItemText,
    ListItemAvatar,
    Avatar
} from '@mui/material';
import FilterListIcon from '@mui/icons-material/FilterList';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import PersonIcon from '@mui/icons-material/Person';
import BusinessIcon from '@mui/icons-material/Business';
import reportService from '../../services/reportService';

const ProfitLossReport = () => {
    // Default to current month
    const currentDate = new Date();
    const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString().split('T')[0];
    const lastDay = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).toISOString().split('T')[0];

    const [startDate, setStartDate] = useState(firstDay);
    const [endDate, setEndDate] = useState(lastDay);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const result = await reportService.getProfitLoss(startDate, endDate);
            setData(result);
        } catch (error) {
            console.error("Failed to fetch P&L data", error);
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

    // Helper to safely access summary data whether it's nested or flat (for backward compatibility during dev)
    const summary = data?.summary || data || {};
    const timeline = data?.timeline || [];
    const byParty = data?.by_party || { customers: [], suppliers: [] };

    return (
        <Box sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
                <AttachMoneyIcon fontSize="large" color="primary" sx={{ mr: 2 }} />
                <Typography variant="h4" component="h1">
                    Profit & Loss Statement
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
                            Apply Report
                        </Button>
                    </Grid>
                </Grid>
            </Paper>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', my: 5 }}>
                    <CircularProgress />
                </Box>
            ) : data ? (
                <Box>
                    {/* Summary Cards */}
                    <Grid container spacing={3} sx={{ mb: 4 }}>
                        <Grid item xs={12} md={4}>
                            <Card sx={{ height: '100%', borderTop: '4px solid #4caf50' }}>
                                <CardContent>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                        <Typography color="text.secondary" gutterBottom variant="h6">
                                            Total Income
                                        </Typography>
                                        <TrendingUpIcon color="success" fontSize="large" />
                                    </Box>
                                    <Typography variant="h4" sx={{ color: '#2e7d32', fontWeight: 'bold', mt: 2 }}>
                                        {formatCurrency(summary.total_sales || 0)}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                                        Total Sales Revenue
                                    </Typography>
                                </CardContent>
                            </Card>
                        </Grid>

                        <Grid item xs={12} md={4}>
                            <Card sx={{ height: '100%', borderTop: '4px solid #f44336' }}>
                                <CardContent>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                        <Typography color="text.secondary" gutterBottom variant="h6">
                                            Total Expenses
                                        </Typography>
                                        <TrendingDownIcon color="error" fontSize="large" />
                                    </Box>
                                    <Typography variant="h4" sx={{ color: '#c62828', fontWeight: 'bold', mt: 2 }}>
                                        {formatCurrency(summary.total_purchases || 0)}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                                        Total Purchases & Costs
                                    </Typography>
                                </CardContent>
                            </Card>
                        </Grid>

                        <Grid item xs={12} md={4}>
                            <Card sx={{ height: '100%', borderTop: `4px solid ${(summary.net_profit || 0) >= 0 ? '#2196f3' : '#ff9800'}` }}>
                                <CardContent>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                        <Typography color="text.secondary" gutterBottom variant="h6">
                                            Net Profit
                                        </Typography>
                                        <AttachMoneyIcon color="primary" fontSize="large" />
                                    </Box>
                                    <Typography
                                        variant="h4"
                                        sx={{
                                            color: (summary.net_profit || 0) >= 0 ? '#1565c0' : '#e65100',
                                            fontWeight: 'bold',
                                            mt: 2
                                        }}
                                    >
                                        {formatCurrency(summary.net_profit || 0)}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                                        {(summary.net_profit || 0) >= 0 ? 'Net Profit' : 'Net Loss'}
                                    </Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                    </Grid>

                    {/* Detailed Analysis Section */}
                    <Grid container spacing={3}>
                        {/* Daily Timeline Table */}
                        <Grid item xs={12} lg={8}>
                            <Paper sx={{ p: 2 }}>
                                <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>Daily Financial Activity</Typography>
                                <TableContainer sx={{ maxHeight: 400 }}>
                                    <Table stickyHeader size="small">
                                        <TableHead>
                                            <TableRow>
                                                <TableCell>Date</TableCell>
                                                <TableCell align="right">Sales</TableCell>
                                                <TableCell align="right">Purchases</TableCell>
                                                <TableCell align="right">Profit</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {timeline.length > 0 ? (
                                                timeline.map((row) => (
                                                    <TableRow key={row.date} hover>
                                                        <TableCell>{new Date(row.date).toLocaleDateString()}</TableCell>
                                                        <TableCell align="right" sx={{ color: 'success.main' }}>
                                                            {formatCurrency(row.sales)}
                                                        </TableCell>
                                                        <TableCell align="right" sx={{ color: 'error.main' }}>
                                                            {formatCurrency(row.purchases)}
                                                        </TableCell>
                                                        <TableCell align="right" sx={{ fontWeight: 'bold' }}>
                                                            {formatCurrency(row.profit)}
                                                        </TableCell>
                                                    </TableRow>
                                                ))
                                            ) : (
                                                <TableRow>
                                                    <TableCell colSpan={4} align="center">No activity in this period</TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            </Paper>
                        </Grid>

                        {/* Top Parties Lists */}
                        <Grid item xs={12} lg={4}>
                            <Grid container spacing={3} direction="column">
                                <Grid item>
                                    <Paper sx={{ p: 2 }}>
                                        <Typography variant="h6" gutterBottom>Top Customers</Typography>
                                        <List dense>
                                            {byParty.customers.length > 0 ? (
                                                byParty.customers.map((party, idx) => (
                                                    <ListItem key={idx}>
                                                        <ListItemAvatar>
                                                            <Avatar sx={{ bgcolor: 'secondary.main' }}>
                                                                <PersonIcon />
                                                            </Avatar>
                                                        </ListItemAvatar>
                                                        <ListItemText
                                                            primary={party.party__name}
                                                            secondary={`Sales: ${formatCurrency(party.total)}`}
                                                        />
                                                    </ListItem>
                                                ))
                                            ) : (
                                                <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>No sales data</Typography>
                                            )}
                                        </List>
                                    </Paper>
                                </Grid>

                                <Grid item>
                                    <Paper sx={{ p: 2 }}>
                                        <Typography variant="h6" gutterBottom>Top Suppliers</Typography>
                                        <List dense>
                                            {byParty.suppliers.length > 0 ? (
                                                byParty.suppliers.map((party, idx) => (
                                                    <ListItem key={idx}>
                                                        <ListItemAvatar>
                                                            <Avatar sx={{ bgcolor: 'warning.main' }}>
                                                                <BusinessIcon />
                                                            </Avatar>
                                                        </ListItemAvatar>
                                                        <ListItemText
                                                            primary={party.party__name}
                                                            secondary={`Purchases: ${formatCurrency(party.total)}`}
                                                        />
                                                    </ListItem>
                                                ))
                                            ) : (
                                                <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>No purchase data</Typography>
                                            )}
                                        </List>
                                    </Paper>
                                </Grid>
                            </Grid>
                        </Grid>
                    </Grid>
                </Box>
            ) : null}
        </Box>
    );
};

export default ProfitLossReport;
