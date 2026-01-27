import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import partyService from '../../services/partyService.js';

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

function BulkPartyForm() {
    const navigate = useNavigate();

    const [parties, setParties] = useState([
        { name: '', email: '', contact_no: '', opening_balance: '0', credit_limit: '0' }
    ]);
    const [loading, setLoading] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [results, setResults] = useState(null);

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

    const validateParties = () => {
        const errors = [];
        parties.forEach((party, index) => {
            if (!party.name.trim()) {
                errors.push(`Row ${index + 1}: Party name is required`);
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

        if (!validateParties()) {
            return;
        }

        setLoading(true);
        setSubmitError('');
        setResults(null);

        try {
            // Filter out empty rows
            const validParties = parties.filter(p => p.name.trim() !== '');

            if (validParties.length === 0) {
                setSubmitError('Please add at least one party with a name');
                setLoading(false);
                return;
            }

            // Transform to API format
            const formattedParties = validParties.map(party => ({
                name: party.name,
                email: party.email || null,
                contact_no: party.contact_no || null,
                opening_balance: parseFloat(party.opening_balance) || 0,
                credit_limit: parseFloat(party.credit_limit) || 0,
            }));

            // Call the bulk create API (service will wrap it in { parties: ... })
            const result = await partyService.bulkCreateParties(formattedParties);
            setResults(result);

            // If all succeeded, navigate back after a delay
            if (result.failed === 0) {
                setTimeout(() => {
                    navigate('/parties');
                }, 2000);
            }
        } catch (err) {
            const errorData = err.response?.data;
            setSubmitError(errorData?.detail || 'Failed to process bulk parties');
        } finally {
            setLoading(false);
        }
    };

    const handleClear = () => {
        setParties([{ name: '', email: '', contact_no: '', opening_balance: '0', credit_limit: '0' }]);
        setResults(null);
        setSubmitError('');
    };

    return (
        <Box sx={{ p: 3 }}>
            <Typography variant="h4" component="h1" gutterBottom>
                👥 Bulk Create Parties
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                Add multiple customers or suppliers at once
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

            <Paper component="form" onSubmit={handleSubmit} sx={{ p: 3 }}>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    💡 <strong>Tip:</strong> Add multiple parties at once. Only the name field is required.
                </Typography>

                <TableContainer sx={{ mb: 2 }}>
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
                        Add Row
                    </MuiButton>
                    <MuiButton type="button" onClick={handleClear} variant="outlined" color="error" startIcon={<DeleteIcon />}>
                        Clear All
                    </MuiButton>
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 3 }}>
                    <MuiButton
                        type="button"
                        onClick={() => navigate('/parties')}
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
                        startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                    >
                        {loading ? 'Processing...' : `Save ${parties.length} ${parties.length > 1 ? 'Parties' : 'Party'}`}
                    </MuiButton>
                </Box>
            </Paper>
        </Box>
    );
}

export default BulkPartyForm;
