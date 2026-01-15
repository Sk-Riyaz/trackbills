import Modal from './Modal.jsx';
import './BulkResultsModal.css';

function BulkResultsModal({ isOpen, onClose, results }) {
    if (!results) return null;

    const { created = 0, updated = 0, failed = 0, results: details } = results;
    const total = created + updated + failed;
    const successCount = created + updated;
    const successRate = total > 0 ? Math.round((successCount / total) * 100) : 0;

    const getStatusIcon = () => {
        if (failed === 0) return '🎉';
        if (successCount > 0) return '✅';
        return '❌';
    };

    const getStatusTitle = () => {
        if (failed === 0) return 'Perfect! All parties processed successfully';
        if (successCount > 0) return 'Bulk Operation Completed';
        return 'Operation Failed';
    };

    const getStatusClass = () => {
        if (failed === 0) return 'success';
        if (successCount > 0) return 'partial';
        return 'error';
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Bulk Operation Results" size="medium">
            <div className="bulk-results-content">
                {/* Status Header */}
                <div className={`results-header ${getStatusClass()}`}>
                    <div className="status-icon">{getStatusIcon()}</div>
                    <h3 className="status-title">{getStatusTitle()}</h3>
                    <div className="success-rate">
                        <div className="rate-circle">
                            <svg viewBox="0 0 36 36" className="circular-chart">
                                <path
                                    className="circle-bg"
                                    d="M18 2.0845
                    a 15.9155 15.9155 0 0 1 0 31.831
                    a 15.9155 15.9155 0 0 1 0 -31.831"
                                />
                                <path
                                    className="circle"
                                    strokeDasharray={`${successRate}, 100`}
                                    d="M18 2.0845
                    a 15.9155 15.9155 0 0 1 0 31.831
                    a 15.9155 15.9155 0 0 1 0 -31.831"
                                />
                            </svg>
                            <div className="rate-text">{successRate}%</div>
                        </div>
                    </div>
                </div>

                {/* Statistics Cards */}
                <div className="stats-grid">
                    {created > 0 && (
                        <div className="stat-card stat-created">
                            <div className="stat-icon">✨</div>
                            <div className="stat-number">{created}</div>
                            <div className="stat-label">Created</div>
                        </div>
                    )}

                    {updated > 0 && (
                        <div className="stat-card stat-updated">
                            <div className="stat-icon">🔄</div>
                            <div className="stat-number">{updated}</div>
                            <div className="stat-label">Updated</div>
                        </div>
                    )}

                    {failed > 0 && (
                        <div className="stat-card stat-failed">
                            <div className="stat-icon">⚠️</div>
                            <div className="stat-number">{failed}</div>
                            <div className="stat-label">Failed</div>
                        </div>
                    )}
                </div>

                {/* Details */}
                {details && details.length > 0 && (
                    <div className="results-details">
                        <h4 className="details-title">Detailed Results</h4>
                        <div className="details-list">
                            {details.map((item, index) => (
                                <div key={index} className={`detail-item detail-${item.status}`}>
                                    <div className="detail-header">
                                        <span className="detail-status-icon">
                                            {item.status === 'created' && '✨'}
                                            {item.status === 'updated' && '🔄'}
                                            {item.status === 'error' && '❌'}
                                        </span>
                                        <span className="detail-name">
                                            {item.data?.name || `Party #${item.index + 1}`}
                                        </span>
                                        <span className={`detail-badge badge-${item.status}`}>
                                            {item.status}
                                        </span>
                                    </div>
                                    {item.errors && (
                                        <div className="detail-errors">
                                            {Object.entries(item.errors).map(([field, messages]) => (
                                                <div key={field} className="error-line">
                                                    <strong>{field}:</strong> {Array.isArray(messages) ? messages.join(', ') : messages}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Actions */}
                <div className="results-actions">
                    <button onClick={onClose} className="btn btn-primary">
                        <span className="btn-icon">✓</span>
                        Got it!
                    </button>
                </div>
            </div>
        </Modal>
    );
}

export default BulkResultsModal;
