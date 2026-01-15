import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import partyService from '../../services/partyService.js';
import './PartyForm.css';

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
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading...</p>
            </div>
        );
    }

    return (
        <div className="party-form-container">
            <div className="form-header">
                <h1>{isEdit ? 'Edit Party' : 'Add New Party'}</h1>
            </div>

            {error && (
                <div className="alert alert-error">
                    <strong>Error:</strong> {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="party-form">
                <div className="form-grid">
                    <div className="form-group">
                        <label htmlFor="name">
                            Name <span className="required">*</span>
                        </label>
                        <input
                            type="text"
                            id="name"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            className={fieldErrors.name ? 'error' : ''}
                            placeholder="Enter party name"
                            required
                        />
                        {fieldErrors.name && (
                            <span className="error-message">{fieldErrors.name}</span>
                        )}
                    </div>

                    <div className="form-group">
                        <label htmlFor="contact_no">Contact Number</label>
                        <input
                            type="text"
                            id="contact_no"
                            name="contact_no"
                            value={formData.contact_no}
                            onChange={handleChange}
                            className={fieldErrors.contact_no ? 'error' : ''}
                            placeholder="10-digit number"
                            maxLength="10"
                        />
                        {fieldErrors.contact_no && (
                            <span className="error-message">{fieldErrors.contact_no}</span>
                        )}
                    </div>

                    <div className="form-group">
                        <label htmlFor="email">Email</label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            className={fieldErrors.email ? 'error' : ''}
                            placeholder="email@example.com"
                        />
                        {fieldErrors.email && (
                            <span className="error-message">{fieldErrors.email}</span>
                        )}
                    </div>

                    <div className="form-group">
                        <label htmlFor="gstin">GSTIN</label>
                        <input
                            type="text"
                            id="gstin"
                            name="gstin"
                            value={formData.gstin}
                            onChange={handleChange}
                            className={fieldErrors.gstin ? 'error' : ''}
                            placeholder="15-character GSTIN"
                            maxLength="15"
                        />
                        {fieldErrors.gstin && (
                            <span className="error-message">{fieldErrors.gstin}</span>
                        )}
                    </div>

                    <div className="form-group full-width">
                        <label htmlFor="address">Address</label>
                        <textarea
                            id="address"
                            name="address"
                            value={formData.address}
                            onChange={handleChange}
                            rows="3"
                            placeholder="Enter full address"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="credit_limit">Credit Limit (₹)</label>
                        <input
                            type="number"
                            id="credit_limit"
                            name="credit_limit"
                            value={formData.credit_limit}
                            onChange={handleChange}
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="opening_balance">Opening Balance (₹)</label>
                        <input
                            type="number"
                            id="opening_balance"
                            name="opening_balance"
                            value={formData.opening_balance}
                            onChange={handleChange}
                            step="0.01"
                            placeholder="0.00"
                        />
                        <small className="help-text">
                            Positive = To Receive, Negative = To Pay
                        </small>
                    </div>
                </div>

                <div className="form-actions">
                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={loading}
                    >
                        {loading ? 'Saving...' : (isEdit ? 'Update Party' : 'Create Party')}
                    </button>
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => navigate('/parties')}
                        disabled={loading}
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    );
}

export default PartyForm;
