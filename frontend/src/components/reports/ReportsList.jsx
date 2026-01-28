import { useNavigate } from 'react-router-dom';
import { Box, Typography, Grid, Card, CardActionArea, CardContent } from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';

const ReportsList = () => {
    const navigate = useNavigate();

    const reports = [
        {
            title: 'Profit & Loss Statement',
            description: 'Analyze your business financial performance over time with detailed breakdowns.',
            icon: <AssessmentIcon sx={{ fontSize: 60, color: 'primary.main' }} />,
            path: '/reports/profit-loss'
        },
        {
            title: 'Item-wise Profit & Loss',
            description: 'Detailed profitability analysis per product.',
            icon: <AssessmentIcon sx={{ fontSize: 60, color: 'secondary.main' }} />,
            path: '/reports/item-profit-loss'
        },
        {
            title: 'Bill-wise Profit & Loss',
            description: 'Profitability analysis per invoice.',
            icon: <AssessmentIcon sx={{ fontSize: 60, color: 'info.main' }} />,
            path: '/reports/bill-profit-loss'
        }
    ];

    return (
        <Box sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
                <AssessmentIcon fontSize="large" color="primary" sx={{ mr: 2 }} />
                <Typography variant="h4" component="h1">
                    Reports Center
                </Typography>
            </Box>

            <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
                Select a report to view detailed analytics and financial statements.
            </Typography>

            <Grid container spacing={3}>
                {reports.map((report, index) => (
                    <Grid item xs={12} sm={6} md={4} key={index}>
                        <Card
                            elevation={3}
                            sx={{
                                height: '100%',
                                transition: 'transform 0.2s',
                                '&:hover': {
                                    transform: 'translateY(-4px)',
                                    boxShadow: 6
                                }
                            }}
                        >
                            <CardActionArea
                                onClick={() => navigate(report.path)}
                                sx={{ height: '100%', p: 2 }}
                            >
                                <CardContent sx={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                    <Box sx={{ mb: 3, p: 2, borderRadius: '50%', bgcolor: 'primary.light', bgOpacity: 0.1 }}>
                                        {report.icon}
                                    </Box>
                                    <Typography variant="h6" component="div" gutterBottom fontWeight="bold">
                                        {report.title}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        {report.description}
                                    </Typography>
                                </CardContent>
                            </CardActionArea>
                        </Card>
                    </Grid>
                ))}
            </Grid>
        </Box>
    );
};

export default ReportsList;
