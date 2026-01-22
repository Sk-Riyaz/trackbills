import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import partyService from '../../services/partyService.js';

// MUI Components
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import MuiButton from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Paper from '@mui/material/Paper';

// Removed import './PartyForm.css';

function PartyForm() {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEdit = !!id;

    const [formData, setFormData] = useState({
        name: '',
        contact_no: '',
        email: '',
        address: '',
        credit_limit: '0',
        opening_balance: '0',
        gstin: '',
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [fieldErrors, setFieldErrors] = useState({});

    useEffect(() => {
        if (isEdit) {
            fetchParty();
        }
    }, [id]);

    const fetchParty = async () => {
        try {
            setLoading(true);
            const data = await partyService.getParty(id);
            setFormData({
                name: data.name || '',
                contact_no: data.contact_no || '',
                email: data.email || '',
                address: data.address || '',
                credit_limit: data.credit_limit || '0',
                opening_balance: data.opening_balance || '0',
                gstin: data.gstin || '',
            });
        } catch (err) {
            setError('Failed to load party details');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        // Clear field error when user types
        if (fieldErrors[name]) {
            setFieldErrors(prev => ({
                ...prev,
                [name]: null
            }));
        }
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.name.trim()) {
            errors.name = 'Name is required';
        }

        if (formData.contact_no && !/^\d{10}$/.test(formData.contact_no)) {
            errors.contact_no = 'Contact must be a 10-digit number';
        }

        if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            errors.email = 'Invalid email format';
        }

        if (formData.gstin && formData.gstin.length !== 15) {
            errors.gstin = 'GSTIN must be 15 characters';
        }

        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        try {
            setLoading(true);
            setError(null);

            if (isEdit) {
                await partyService.updateParty(id, formData);
            } else {
                await partyService.createParty(formData);
            }

            navigate('/parties');
        } catch (err) {
            console.error('Error saving party:', err);

            if (err.response?.data) {
                // Handle Django validation errors
                const backendErrors = err.response.data;
                if (typeof backendErrors === 'object') {
                    setFieldErrors(backendErrors);
                } else {
                    setError(backendErrors.detail || 'Failed to save party');
                }
            } else {
                setError('Failed to save party. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    };

    if (loading && isEdit) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
                <CircularProgress />
                <Typography variant="h6" sx={{ ml: 2 }}>Loading...</Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ p: 3 }}>
            <Typography variant="h4" component="h1" gutterBottom>{isEdit ? 'Edit Party' : 'Add New Party'}</Typography>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    <strong>Error:</strong> {error}
                </Alert>
            )}

            <Paper component="form" onSubmit={handleSubmit} sx={{ p: 3 }}>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3, mb: 3 }}>
                    <TextField
                        fullWidth
                        label="Name" 
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        error={!!fieldErrors.name}
                        helperText={fieldErrors.name}
                        placeholder="Enter party name"
                        required
                    />

                    <TextField
                        fullWidth
                        label="Contact Number"
                        id="contact_no"
                        name="contact_no"
                        value={formData.contact_no}
                        onChange={handleChange}
                        error={!!fieldErrors.contact_no}
                        helperText={fieldErrors.contact_no}
                        placeholder="10-digit number"
                        inputProps={{ maxLength: 10 }}
                    />

                    <TextField
                        fullWidth
                        label="Email"
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        error={!!fieldErrors.email}
                        helperText={fieldErrors.email}
                        placeholder="email@example.com"
                    />

                    <TextField
                        fullWidth
                        label="GSTIN"
                        id="gstin"
                        name="gstin"
                        value={formData.gstin}
                        onChange={handleChange}
                        error={!!fieldErrors.gstin}
                        helperText={fieldErrors.gstin}
                        placeholder="15-character GSTIN"
                        inputProps={{ maxLength: 15 }}
                    />

                    <TextField
                        fullWidth
                        label="Address"
                        id="address"
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        multiline
                        rows={3}
                        placeholder="Enter full address"
                        sx={{ gridColumn: '1 / -1' }}
                    />

                    <TextField
                        fullWidth
                        label="Credit Limit (₹)"
                        type="number"
                        id="credit_limit"
                        name="credit_limit"
                        value={formData.credit_limit}
                        onChange={handleChange}
                        inputProps={{ step: "0.01", min: "0" }}
                        placeholder="0.00"
                    />

                    <TextField
                        fullWidth
                        label="Opening Balance (₹)"
                        type="number"
                        id="opening_balance"
                        name="opening_balance"
                        value={formData.opening_balance}
                        onChange={handleChange}
                        inputProps={{ step: "0.01" }}
                        placeholder="0.00"
                        helperText="Positive = To Receive, Negative = To Pay"
                    />
                </Box>

                <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
                    <MuiButton
                        type="submit"
                        variant="contained"
                        color="primary"
                        disabled={loading}
                    >
                        {loading ? <CircularProgress size={24} color="inherit" /> : (isEdit ? 'Update Party' : 'Create Party')}
                    </MuiButton>
                    <MuiButton
                        type="button"
                        variant="outlined"
                        color="secondary"
                        onClick={() => navigate('/parties')}
                        disabled={loading}
                    >
                        Cancel
                    </MuiButton>
                </Box>
            </Paper>
        </Box>
    );
}

export default PartyForm;