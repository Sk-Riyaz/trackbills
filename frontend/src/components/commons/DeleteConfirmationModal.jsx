import Modal from './Modal.jsx';
import './DeleteConfirmationModal.css';

function DeleteConfirmationModal({ isOpen, onClose, onConfirm, itemName, itemType = 'party' }) {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Confirm Deletion" size="small">
            <div className="delete-modal-content">
                <div className="delete-icon">
                    <span>⚠️</span>
                </div>

                <h3 className="delete-title">Delete {itemType}?</h3>

                <p className="delete-message">
                    Are you sure you want to delete <strong>"{itemName}"</strong>?
                </p>

                <div className="delete-warning">
                    <span className="warning-icon">❗</span>
                    <p>This action cannot be undone. All associated data will be permanently removed.</p>
                </div>

                <div className="delete-actions">
                    <button className="btn btn-cancel" onClick={onClose}>
                        <span className="btn-icon">✕</span>
                        Cancel
                    </button>
                    <button className="btn btn-delete" onClick={onConfirm}>
                        <span className="btn-icon">🗑️</span>
                        Yes, Delete
                    </button>
                </div>
            </div>
        </Modal>
    );
}

export default DeleteConfirmationModal;
