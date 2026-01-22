import Modal from '../ui/Modal.jsx'; // Using the MUI-wrapped Modal
import PropTypes from 'prop-types';

// MUI Components
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import MuiButton from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

// Icons
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import DoneIcon from '@mui/icons-material/Done';

// Removed import './BulkResultsModal.css';

function BulkResultsModal({ isOpen, onClose, results }) {
    if (!results) return null;

    const { created = 0, updated = 0, failed = 0, results: details } = results;
    const total = created + updated + failed;
    const successCount = created + updated;
    const successRate = total > 0 ? Math.round((successCount / total) * 100) : 0;

    const getStatusIcon = () => {
        if (failed === 0) return <CheckCircleOutlineIcon sx={{ fontSize: 40, color: 'success.main' }} />;
        if (successCount > 0) return <InfoOutlinedIcon sx={{ fontSize: 40, color: 'info.main' }} />;
        return <ErrorOutlineIcon sx={{ fontSize: 40, color: 'error.main' }} />;
    };

    const getStatusTitle = () => {
        if (failed === 0) return 'Perfect! All parties processed successfully';
        if (successCount > 0) return 'Bulk Operation Completed';
        return 'Operation Failed';
    };

    const getStatusSeverity = () => {
        if (failed === 0) return 'success';
        if (successCount > 0) return 'info';
        return 'error';
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Bulk Operation Results" size="medium">
            <DialogContent dividers>
                <Box sx={{ textAlign: 'center', mb: 3 }}>
                    <Box sx={{ mb: 2 }}>{getStatusIcon()}</Box>
                    <Typography variant="h5" component="h3" gutterBottom>{getStatusTitle()}</Typography>
                    <Typography variant="body2" color="text.secondary">Overall success rate: {successRate}%</Typography>
                </Box>

                {/* Statistics Cards */}
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: 2, mb: 3 }}>
                    {created > 0 && (
                        <Paper elevation={1} sx={{ p: 2, textAlign: 'center', bgcolor: 'success.light' }}>
                            <Typography variant="h5" color="success.dark" sx={{ fontWeight: 'bold' }}>{created}</Typography>
                            <Typography variant="subtitle2" color="success.dark">Created</Typography>
                        </Paper>
                    )}

                    {updated > 0 && (
                        <Paper elevation={1} sx={{ p: 2, textAlign: 'center', bgcolor: 'info.light' }}>
                            <Typography variant="h5" color="info.dark" sx={{ fontWeight: 'bold' }}>{updated}</Typography>
                            <Typography variant="subtitle2" color="info.dark">Updated</Typography>
                        </Paper>
                    )}

                    {failed > 0 && (
                        <Paper elevation={1} sx={{ p: 2, textAlign: 'center', bgcolor: 'error.light' }}>
                            <Typography variant="h5" color="error.dark" sx={{ fontWeight: 'bold' }}>{failed}</Typography>
                            <Typography variant="subtitle2" color="error.dark">Failed</Typography>
                        </Paper>
                    )}
                </Box>

                {/* Details */}
                {details && details.length > 0 && (
                    <Box sx={{ maxHeight: 300, overflowY: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 1 }}>
                        <Typography variant="h6" gutterBottom sx={{ px: 1, pt: 1 }}>Detailed Results</Typography>
                        {details.map((item, index) => (
                            <Alert
                                key={index}
                                severity={item.status === 'error' ? 'error' : 'success'}
                                sx={{ mb: 1, display: 'flex', alignItems: 'center' }}
                                icon={item.status === 'created' ? <CheckCircleOutlineIcon fontSize="inherit" /> : item.status === 'updated' ? <InfoOutlinedIcon fontSize="inherit" /> : <ErrorOutlineIcon fontSize="inherit" />}
                            >
                                <Box>
                                    <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                                        {item.data?.name || `Party #${index + 1}`}
                                        <Chip label={item.status} size="small" color={item.status === 'error' ? 'error' : 'success'} sx={{ ml: 1 }} />
                                    </Typography>
                                    {item.errors && (
                                        <Box component="ul" sx={{ mt: 0.5, pl: 2 }}>
                                            {Object.entries(item.errors).map(([field, messages]) => (
                                                <Typography component="li" variant="body2" key={field}>
                                                    <strong>{field}:</strong> {Array.isArray(messages) ? messages.join(', ') : messages}
                                                </Typography>
                                            ))}
                                        </Box>
                                    )}
                                </Box>
                            </Alert>
                        ))}
                    </Box>
                )}
            </DialogContent>
            <DialogActions sx={{ justifyContent: 'flex-end', p: 2 }}>
                <MuiButton onClick={onClose} variant="contained" color="primary" startIcon={<DoneIcon />}>
                    Got it!
                </MuiButton>
            </DialogActions>
        </Modal>
    );
}

BulkResultsModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    results: PropTypes.shape({
        created: PropTypes.number,
        updated: PropTypes.number,
        failed: PropTypes.number,
        results: PropTypes.arrayOf(PropTypes.shape({
            status: PropTypes.oneOf(['created', 'updated', 'error']).isRequired,
            data: PropTypes.object,
            errors: PropTypes.object,
            index: PropTypes.number,
        }))
    }),
};

export default BulkResultsModal;