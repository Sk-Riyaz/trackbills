import { useState } from 'react';
import Modal from '../ui/Modal.jsx'; // Using the MUI-wrapped Modal
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
// MUI Components
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import MuiButton from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import TableContainer from '@mui/material/TableContainer';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TableBody from '@mui/material/TableBody';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';

// Icons
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';


function BulkPartyModal({ isOpen, onClose, onSuccess }) {
    const navigate = useNavigate();

    const [parties, setParties] = useState([
        { name: '', email: '', contact_no: '', opening_balance: '0', credit_limit: '0' }
    ]);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState([]);

    const addPartyRow = () => {
        setParties([...parties, { name: '', email: '', contact_no: '', opening_balance: '0', credit_limit: '0' }]);
    };

    const removePartyRow = (index) => {
        if (parties.length > 1) {
            const newParties = parties.filter((_, i) => i !== index);
            setParties(newParties);
        }
    };

    const updateParty = (index, field, value) => {
        const newParties = [...parties];
        newParties[index][field] = value;
        setParties(newParties);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrors([]);

        try {
            // Filter out empty rows
            const validParties = parties.filter(p => p.name.trim() !== '');

            if (validParties.length === 0) {
                setErrors(['Please add at least one party with a name']);
                setLoading(false);
                return;
            }

            // Call the bulk create API
            await onSuccess(validParties);

            // Reset form
            setParties([{ name: '', email: '', contact_no: '', opening_balance: '0', credit_limit: '0' }]);
            onClose();
        } catch (err) {
            setErrors([err.response?.data?.detail || 'Failed to create parties']);
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setParties([{ name: '', email: '', contact_no: '', opening_balance: '0', credit_limit: '0' }]);
        setErrors([]);
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={handleClose} title="Bulk Add Parties" size="large">
            <Box component="form" onSubmit={handleSubmit} sx={{ p: 2 }}>
                {errors.length > 0 && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {errors.map((error, idx) => (
                            <Typography key={idx} variant="body2">⚠️ {error}</Typography>
                        ))}
                    </Alert>
                )}

                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    💡 <strong>Tip:</strong> Add multiple parties at once. Only the name field is required.
                </Typography>

                <TableContainer component={Paper} sx={{ mb: 2 }}>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell sx={{ width: '5%' }}>#</TableCell>
                                <TableCell sx={{ width: '20%' }}>Name *</TableCell>
                                <TableCell sx={{ width: '20%' }}>Email</TableCell>
                                <TableCell sx={{ width: '15%' }}>Contact No.</TableCell>
                                <TableCell sx={{ width: '20%' }}>Opening Balance</TableCell>
                                <TableCell sx={{ width: '10%' }}>Credit Limit</TableCell>
                                <TableCell sx={{ width: '10%' }}>Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {parties.map((party, index) => (
                                <TableRow key={index}>
                                    <TableCell>{index + 1}</TableCell>
                                    <TableCell>
                                        <TextField
                                            fullWidth
                                            variant="outlined"
                                            size="small"
                                            value={party.name}
                                            onChange={(e) => updateParty(index, 'name', e.target.value)}
                                            placeholder="Party name"
                                            required
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <TextField
                                            fullWidth
                                            variant="outlined"
                                            size="small"
                                            type="email"
                                            value={party.email}
                                            onChange={(e) => updateParty(index, 'email', e.target.value)}
                                            placeholder="email@example.com"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <TextField
                                            fullWidth
                                            variant="outlined"
                                            size="small"
                                            type="text"
                                            value={party.contact_no}
                                            onChange={(e) => updateParty(index, 'contact_no', e.target.value)}
                                            placeholder="1234567890"
                                            inputProps={{ pattern: "[0-9]{10}", maxLength: 10 }}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <TextField
                                            fullWidth
                                            variant="outlined"
                                            size="small"
                                            type="number"
                                            value={party.opening_balance}
                                            onChange={(e) => updateParty(index, 'opening_balance', e.target.value)}
                                            placeholder="0.00"
                                            inputProps={{ step: "0.01" }}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <TextField
                                            fullWidth
                                            variant="outlined"
                                            size="small"
                                            type="number"
                                            value={party.credit_limit}
                                            onChange={(e) => updateParty(index, 'credit_limit', e.target.value)}
                                            placeholder="0.00"
                                            inputProps={{ step: "0.01" }}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <IconButton
                                            onClick={() => removePartyRow(index)}
                                            color="error"
                                            disabled={parties.length === 1}
                                            title="Remove row"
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
                    <MuiButton type="button" onClick={addPartyRow} variant="outlined" startIcon={<AddIcon />}>
                        Add Another Party
                    </MuiButton>
                    <Typography variant="subtitle1">Total: {parties.length} {parties.length === 1 ? 'party' : 'parties'}</Typography>
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                    <MuiButton type="button" onClick={handleClose} variant="outlined" color="secondary" disabled={loading} startIcon={<CancelIcon />}>
                        Cancel
                    </MuiButton>
                    <MuiButton type="submit" variant="contained" color="primary" disabled={loading} startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}>
                        {loading ? 'Creating...' : 'Create All Parties'}
                    </MuiButton>
                </Box>
            </Box>
        </Modal>
    );
}

BulkPartyModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    onSuccess: PropTypes.func.isRequired,
};

export default BulkPartyModal;