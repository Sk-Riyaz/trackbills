import Modal from '../ui/Modal.jsx'; // Using the MUI-wrapped Modal
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';

// MUI Components
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import MuiButton from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';
import { useTheme } from '@mui/material/styles';

// Icons
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import EditIcon from '@mui/icons-material/Edit';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';

// Removed import './PartyViewModal.css';

function PartyViewModal({ isOpen, onClose, party }) {
    const navigate = useNavigate();
    const theme = useTheme();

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
                color: 'success',
                icon: '💰'
            };
        } else if (balance < 0) {
            return {
                status: 'To Pay',
                color: 'error',
                icon: '💸'
            };
        } else {
            return {
                status: 'Balanced',
                color: 'info',
                icon: '✅'
            };
        }
    };

    const balanceInfo = getBalanceInfo();

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Party Details" size="large">
            <Box sx={{ p: 2 }}>
                {/* Header Section */}
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                    <Avatar sx={{ bgcolor: theme.palette.primary.main, width: 60, height: 60, mr: 2, fontSize: '2rem' }}>
                        {party.name?.[0]?.toUpperCase() || '?'}
                    </Avatar>
                    <Box>
                        <Typography variant="h5" component="h2" gutterBottom>{party.name}</Typography>
                        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                            {party.email && (
                                <Chip
                                    icon={<EmailIcon />}
                                    label={party.email}
                                    variant="outlined"
                                    size="small"
                                />
                            )}
                            {party.contact_no && (
                                <Chip
                                    icon={<PhoneIcon />}
                                    label={party.contact_no}
                                    variant="outlined"
                                    size="small"
                                />
                            )}
                        </Box>
                    </Box>
                </Box>

                {/* Balance Section */}
                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        bgcolor: `${balanceInfo.color}.light`,
                        color: `${balanceInfo.color}.dark`,
                        p: 2,
                        borderRadius: theme.shape.borderRadius,
                        mb: 3,
                    }}
                >
                    <Typography variant="h4" sx={{ mr: 2 }}>{balanceInfo.icon}</Typography>
                    <Box>
                        <Typography variant="subtitle1">{balanceInfo.status}</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>₹{Math.abs(parseFloat(party.balance || 0)).toFixed(2)}</Typography>
                    </Box>
                </Box>

                {/* Details Grid */}
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3, mb: 3 }}>
                    <Box>
                        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <AccountBalanceWalletIcon fontSize="small" /> Financial Information
                        </Typography>
                        <Box sx={{ mb: 1, display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="subtitle2">Credit Limit:</Typography>
                            <Typography variant="body1">₹{parseFloat(party.credit_limit || 0).toFixed(2)}</Typography>
                        </Box>
                        <Box sx={{ mb: 1, display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="subtitle2">Opening Balance:</Typography>
                            <Typography variant="body1">₹{parseFloat(party.opening_balance || 0).toFixed(2)}</Typography>
                        </Box>
                        <Box sx={{ mb: 1, display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="subtitle2">Current Balance:</Typography>
                            <Typography variant="body1">₹{parseFloat(party.balance || 0).toFixed(2)}</Typography>
                        </Box>
                    </Box>

                    <Box>
                        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <LocationOnIcon fontSize="small" /> Business Details
                        </Typography>
                        <Box sx={{ mb: 1, display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="subtitle2">GSTIN:</Typography>
                            <Typography variant="body1">{party.gstin || 'N/A'}</Typography>
                        </Box>
                        <Box sx={{ mb: 1, display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="subtitle2">Created:</Typography>
                            <Typography variant="body1">
                                {party.created_at ? new Date(party.created_at).toLocaleDateString() : 'N/A'}
                            </Typography>
                        </Box>
                        <Box sx={{ mb: 1, display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="subtitle2">Updated:</Typography>
                            <Typography variant="body1">
                                {party.updated_at ? new Date(party.updated_at).toLocaleDateString() : 'N/A'}
                            </Typography>
                        </Box>
                    </Box>
                </Box>

                {/* Address Sections */}
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3, mb: 3 }}>
                    <Box>
                        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <LocationOnIcon fontSize="small" /> Primary Address
                        </Typography>
                        <Typography variant="body2" color="text.secondary">{formatAddress(party.address_data)}</Typography>
                    </Box>

                    {party.billing_address_data && (
                        <Box>
                            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <LocationOnIcon fontSize="small" /> Billing Address
                            </Typography>
                            <Typography variant="body2" color="text.secondary">{formatAddress(party.billing_address_data)}</Typography>
                        </Box>
                    )}
                </Box>

                <Divider sx={{ my: 3 }} />

                {/* Action Buttons */}
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                    <MuiButton variant="outlined" color="secondary" onClick={onClose}>
                        Close
                    </MuiButton>
                    <MuiButton
                        variant="contained"
                        color="primary"
                        onClick={() => {
                            onClose();
                            navigate(`/parties/${party.id}/edit`);
                        }}
                        startIcon={<EditIcon />}
                    >
                        Edit Party
                    </MuiButton>
                </Box>
            </Box>
        </Modal>
    );
}

PartyViewModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    party: PropTypes.object,
};

export default PartyViewModal;