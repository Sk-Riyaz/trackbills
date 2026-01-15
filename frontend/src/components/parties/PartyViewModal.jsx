import Modal from '../commons/Modal.jsx';
import './PartyViewModal.css';

function PartyViewModal({ isOpen, onClose, party }) {
    if (!party) return null;

    const formatAddress = (address) => {
        if (!address) return 'N/A';
        const parts = [
            address.line1,
            address.line2,
            address.city,
            address.state,
            address.pincode,
            address.country
        ].filter(Boolean);
        return parts.length > 0 ? parts.join(', ') : 'N/A';
    };

    const getBalanceInfo = () => {
        const balance = parseFloat(party.balance || 0);
        if (balance > 0) {
            return {
                status: 'To Receive',
                className: 'balance-positive',
                icon: '💰'
            };
        } else if (balance < 0) {
            return {
                status: 'To Pay',
                className: 'balance-negative',
                icon: '💸'
            };
        } else {
            return {
                status: 'Balanced',
                className: 'balance-zero',
                icon: '✅'
            };
        }
    };

    const balanceInfo = getBalanceInfo();

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Party Details" size="large">
            <div className="party-view-content">
                {/* Header Section */}
                <div className="party-view-header">
                    <div className="party-avatar">
                        <span>{party.name?.[0]?.toUpperCase() || '?'}</span>
                    </div>
                    <div className="party-main-info">
                        <h2>{party.name}</h2>
                        <div className="party-meta">
                            {party.email && (
                                <span className="meta-item">
                                    <span className="meta-icon">📧</span>
                                    {party.email}
                                </span>
                            )}
                            {party.contact_no && (
                                <span className="meta-item">
                                    <span className="meta-icon">📱</span>
                                    {party.contact_no}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Balance Section */}
                <div className={`balance-section ${balanceInfo.className}`}>
                    <div className="balance-icon">{balanceInfo.icon}</div>
                    <div className="balance-info">
                        <div className="balance-label">{balanceInfo.status}</div>
                        <div className="balance-amount">₹{Math.abs(party.balance || 0).toFixed(2)}</div>
                    </div>
                </div>

                {/* Details Grid */}
                <div className="details-grid">
                    <div className="detail-section">
                        <h3 className="section-title">💼 Financial Information</h3>
                        <div className="detail-row">
                            <span className="detail-label">Credit Limit:</span>
                            <span className="detail-value">₹{parseFloat(party.credit_limit || 0).toFixed(2)}</span>
                        </div>
                        <div className="detail-row">
                            <span className="detail-label">Opening Balance:</span>
                            <span className="detail-value">₹{parseFloat(party.opening_balance || 0).toFixed(2)}</span>
                        </div>
                        <div className="detail-row">
                            <span className="detail-label">Current Balance:</span>
                            <span className="detail-value">₹{parseFloat(party.balance || 0).toFixed(2)}</span>
                        </div>
                    </div>

                    <div className="detail-section">
                        <h3 className="section-title">🏢 Business Details</h3>
                        <div className="detail-row">
                            <span className="detail-label">GSTIN:</span>
                            <span className="detail-value">{party.gstin || 'N/A'}</span>
                        </div>
                        <div className="detail-row">
                            <span className="detail-label">Created:</span>
                            <span className="detail-value">
                                {party.created_at ? new Date(party.created_at).toLocaleDateString() : 'N/A'}
                            </span>
                        </div>
                        <div className="detail-row">
                            <span className="detail-label">Updated:</span>
                            <span className="detail-value">
                                {party.updated_at ? new Date(party.updated_at).toLocaleDateString() : 'N/A'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Address Sections */}
                <div className="address-sections">
                    <div className="address-section">
                        <h3 className="section-title">📍 Primary Address</h3>
                        <p className="address-text">{formatAddress(party.address_data)}</p>
                    </div>

                    {party.billing_address_data && (
                        <div className="address-section">
                            <h3 className="section-title">🧾 Billing Address</h3>
                            <p className="address-text">{formatAddress(party.billing_address_data)}</p>
                        </div>
                    )}
                </div>

                {/* Action Buttons */}
                <div className="modal-actions">
                    <button className="btn btn-secondary" onClick={onClose}>
                        Close
                    </button>
                    <button className="btn btn-create" onClick={() => {
                        onClose();
                        window.location.href = `/parties/${party.id}/edit`;
                    }}>
                        <span className="btn-icon">✏️</span>
                        Edit Party
                    </button>
                </div>
            </div>
        </Modal>
    );
}

export default PartyViewModal;
