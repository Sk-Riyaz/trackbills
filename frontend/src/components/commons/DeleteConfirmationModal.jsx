import Modal from '../ui/Modal.jsx'; // Using the MUI-wrapped Modal
import PropTypes from 'prop-types';

// MUI Components
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import MuiButton from '@mui/material/Button';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Alert from '@mui/material/Alert';

// Icons
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import CancelIcon from '@mui/icons-material/Cancel';

// Removed import './DeleteConfirmationModal.css';

function DeleteConfirmationModal({ isOpen, onClose, onConfirm, itemName, itemType = 'party' }) {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Confirm Deletion" size="small">
            <DialogContent dividers sx={{ textAlign: 'center', p: 3 }}>
                <WarningAmberIcon sx={{ fontSize: 60, color: 'warning.main', mb: 2 }} />
                <Typography variant="h5" component="h3" gutterBottom>
                    Delete {itemType}?
                </Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>
                    Are you sure you want to delete <strong>"{itemName}"</strong>?
                </Typography>
                <Alert severity="error" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <WarningAmberIcon fontSize="small" /> This action cannot be undone. All associated data will be permanently removed.
                    </Typography>
                </Alert>
            </DialogContent>
            <DialogActions sx={{ justifyContent: 'center', p: 2 }}>
                <MuiButton variant="outlined" color="secondary" onClick={onClose} startIcon={<CancelIcon />}>
                    Cancel
                </MuiButton>
                <MuiButton variant="contained" color="error" onClick={onConfirm} startIcon={<DeleteForeverIcon />}>
                    Yes, Delete
                </MuiButton>
            </DialogActions>
        </Modal>
    );
}

DeleteConfirmationModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    onConfirm: PropTypes.func.isRequired,
    itemName: PropTypes.string,
    itemType: PropTypes.string,
};

export default DeleteConfirmationModal;