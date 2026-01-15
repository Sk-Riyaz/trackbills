import { useState } from 'react';
import Modal from '../commons/Modal.jsx';
import './BulkPartyModal.css';

function BulkPartyModal({ isOpen, onClose, onSuccess }) {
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
            <form onSubmit={handleSubmit} className="bulk-party-form">
                {errors.length > 0 && (
                    <div className="bulk-errors">
                        {errors.map((error, idx) => (
                            <div key={idx} className="error-message">⚠️ {error}</div>
                        ))}
                    </div>
                )}

                <div className="bulk-instructions">
                    <p>💡 <strong>Tip:</strong> Add multiple parties at once. Only the name field is required.</p>
                </div>

                <div className="bulk-table-container">
                    <table className="bulk-table">
                        <thead>
                            <tr>
                                <th className="col-number">#</th>
                                <th className="col-name">Name *</th>
                                <th className="col-email">Email</th>
                                <th className="col-contact">Contact No.</th>
                                <th className="col-balance">Opening Balance</th>
                                <th className="col-credit">Credit Limit</th>
                                <th className="col-actions">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {parties.map((party, index) => (
                                <tr key={index} className="party-row">
                                    <td className="col-number">{index + 1}</td>
                                    <td className="col-name">
                                        <input
                                            type="text"
                                            value={party.name}
                                            onChange={(e) => updateParty(index, 'name', e.target.value)}
                                            placeholder="Party name"
                                            className="form-input"
                                            required
                                        />
                                    </td>
                                    <td className="col-email">
                                        <input
                                            type="email"
                                            value={party.email}
                                            onChange={(e) => updateParty(index, 'email', e.target.value)}
                                            placeholder="email@example.com"
                                            className="form-input"
                                        />
                                    </td>
                                    <td className="col-contact">
                                        <input
                                            type="text"
                                            value={party.contact_no}
                                            onChange={(e) => updateParty(index, 'contact_no', e.target.value)}
                                            placeholder="1234567890"
                                            className="form-input"
                                            pattern="[0-9]{10}"
                                            maxLength="10"
                                        />
                                    </td>
                                    <td className="col-balance">
                                        <input
                                            type="number"
                                            value={party.opening_balance}
                                            onChange={(e) => updateParty(index, 'opening_balance', e.target.value)}
                                            placeholder="0.00"
                                            className="form-input"
                                            step="0.01"
                                        />
                                    </td>
                                    <td className="col-credit">
                                        <input
                                            type="number"
                                            value={party.credit_limit}
                                            onChange={(e) => updateParty(index, 'credit_limit', e.target.value)}
                                            placeholder="0.00"
                                            className="form-input"
                                            step="0.01"
                                        />
                                    </td>
                                    <td className="col-actions">
                                        <button
                                            type="button"
                                            onClick={() => removePartyRow(index)}
                                            className="btn-remove"
                                            disabled={parties.length === 1}
                                            title="Remove row"
                                        >
                                            🗑️
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="bulk-actions-top">
                    <button type="button" onClick={addPartyRow} className="btn btn-add-row">
                        <span className="btn-icon">➕</span>
                        Add Another Party
                    </button>
                    <span className="party-count">Total: {parties.length} {parties.length === 1 ? 'party' : 'parties'}</span>
                </div>

                <div className="bulk-form-actions">
                    <button type="button" onClick={handleClose} className="btn btn-secondary" disabled={loading}>
                        <span className="btn-icon">✕</span>
                        Cancel
                    </button>
                    <button type="submit" className="btn btn-create" disabled={loading}>
                        <span className="btn-icon">{loading ? '⏳' : '💾'}</span>
                        {loading ? 'Creating...' : 'Create All Parties'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

export default BulkPartyModal;
