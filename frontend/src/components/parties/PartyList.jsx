import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import partyService from '../../services/partyService.js';
import PartyViewModal from './PartyViewModal.jsx';
import DeleteConfirmationModal from '../commons/DeleteConfirmationModal.jsx';
import BulkPartyModal from './BulkPartyModal.jsx';
import BulkResultsModal from '../commons/BulkResultsModal.jsx';

// MUI Components
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import MuiButton from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Paper from '@mui/material/Paper';
import TableContainer from '@mui/material/TableContainer';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TableBody from '@mui/material/TableBody';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import InputAdornment from '@mui/material/InputAdornment';

// Icons
import GroupIcon from '@mui/icons-material/Group';
import AddIcon from '@mui/icons-material/Add';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DownloadIcon from '@mui/icons-material/Download';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';

// Removed import './PartyList.css';

function PartyList() {
    const [parties, setParties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const navigate = useNavigate();

    // Modal states
    const [viewModalOpen, setViewModalOpen] = useState(false);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [bulkModalOpen, setBulkModalOpen] = useState(false);
    const [resultsModalOpen, setResultsModalOpen] = useState(false);
    const [selectedParty, setSelectedParty] = useState(null);
    const [bulkResults, setBulkResults] = useState(null);

    useEffect(() => {
        fetchParties();
    }, []);

    const fetchParties = async (search = '') => {
        try {
            setLoading(true);
            setError(null);
            const data = await partyService.getParties(search);
            setParties(data.results || data);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to load parties');
            console.error('Error fetching parties:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        fetchParties(searchTerm);
    };

    const handleView = (party) => {
        setSelectedParty(party);
        setViewModalOpen(true);
    };

    const handleDeleteClick = (party) => {
        setSelectedParty(party);
        setDeleteModalOpen(true);
    };

    const handleDeleteConfirm = async () => {
        try {
            await partyService.deleteParty(selectedParty.id);
            setDeleteModalOpen(false);
            setSelectedParty(null);
            fetchParties(searchTerm);
        } catch (err) {
            alert('Failed to delete party: ' + (err.response?.data?.detail || err.message));
        }
    };

    const handleBulkCreate = async (partiesData) => {
        try {
            const result = await partyService.bulkCreateParties(partiesData);

            // Store results and show results modal
            setBulkResults(result);
            setResultsModalOpen(true);

            // Refresh the list
            fetchParties(searchTerm);
        } catch (err) {
            throw err; // Let the modal handle the error
        }
    };

    return (
        <Box sx={{ p: 3 }}>
            {/* Section Header with CRUD Buttons */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Box>
                    <Typography variant="h4" component="h1" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <GroupIcon fontSize="large" /> Parties
                    </Typography>
                    <Typography variant="body1" color="text.secondary">Manage your customers and suppliers</Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    <MuiButton component="a" href="/parties/new" variant="contained" color="primary" startIcon={<AddIcon />}>
                        Add Party
                    </MuiButton>
                    <MuiButton onClick={() => setBulkModalOpen(true)} variant="outlined" color="secondary" startIcon={<UploadFileIcon />}>
                        Bulk Add
                    </MuiButton>
                    <MuiButton variant="outlined" color="secondary" startIcon={<DownloadIcon />}>
                        Import
                    </MuiButton>
                    <MuiButton variant="outlined" color="secondary" startIcon={<DownloadIcon />}>
                        Export
                    </MuiButton>
                </Box>
            </Box>

            {/* Search Bar */}
            <Box component="form" onSubmit={handleSearch} sx={{ display: 'flex', gap: 1, mb: 3 }}>
                <TextField
                    fullWidth
                    variant="outlined"
                    placeholder="Search by name, contact, or email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon />
                            </InputAdornment>
                        ),
                    }}
                />
                <MuiButton type="submit" variant="contained" color="primary">
                    Search
                </MuiButton>
                <MuiButton
                    type="button"
                    variant="outlined"
                    color="secondary"
                    onClick={() => {
                        setSearchTerm('');
                        fetchParties('');
                    }}
                >
                    Clear
                </MuiButton>
            </Box>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    <strong>Error:</strong> {error}
                </Alert>
            )}

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200 }}>
                    <CircularProgress />
                    <Typography variant="h6" sx={{ ml: 2 }}>Loading parties...</Typography>
                </Box>
            ) : parties.length === 0 ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: 200, color: 'text.secondary' }}>
                    <Typography variant="h6">No parties found</Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>Start by adding your first customer or supplier</Typography>
                    <MuiButton component="a" href="/parties/new" variant="contained" color="primary" sx={{ mt: 2 }}>
                        <AddIcon sx={{ mr: 1 }} /> Add Party
                    </MuiButton>
                </Box>
            ) : (
                <TableContainer component={Paper}>
                    <Table sx={{ minWidth: 650 }} aria-label="party table">
                        <TableHead>
                            <TableRow>
                                <TableCell>Name</TableCell>
                                <TableCell>Contact</TableCell>
                                <TableCell>Balance</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {parties.map((party) => (
                                <TableRow key={party.id} hover>
                                    <TableCell>
                                        <Typography variant="body1" component="strong">{party.name}</Typography>
                                        {party.email && <Typography variant="body2" color="text.muted">{party.email}</Typography>}
                                    </TableCell>
                                    <TableCell>{party.contact_no || '-'}</TableCell>
                                    <TableCell sx={{ color: party.balance >= 0 ? 'success.main' : 'error.main' }}>
                                        ₹{Math.abs(parseFloat(party.balance || 0)).toFixed(2)}
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label={party.balance_status}
                                            color={party.balance > 0 ? 'success' : party.balance < 0 ? 'error' : 'default'}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <MuiButton
                                            onClick={() => handleView(party)}
                                            variant="outlined"
                                            color="info"
                                            size="small"
                                            sx={{ mr: 1 }}
                                            startIcon={<VisibilityIcon fontSize="small" />}
                                        >
                                            View
                                        </MuiButton>
                                        <MuiButton component="a" href={`/parties/${party.id}/edit`} variant="outlined" color="warning" size="small" sx={{ mr: 1 }} startIcon={<EditIcon fontSize="small" />}>
                                            Edit
                                        </MuiButton>
                                        <MuiButton
                                            onClick={() => handleDeleteClick(party)}
                                            variant="outlined"
                                            color="error"
                                            size="small"
                                            startIcon={<DeleteIcon fontSize="small" />}
                                        >
                                            Delete
                                        </MuiButton>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            <Box sx={{ mt: 3, textAlign: 'right' }}>
                <Typography variant="subtitle1">Total Parties: {parties.length}</Typography>
            </Box>

            {/* Modals - These remain custom for now, their internal components will be updated later */}
            <PartyViewModal
                isOpen={viewModalOpen}
                onClose={() => setViewModalOpen(false)}
                party={selectedParty}
            />

            <DeleteConfirmationModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                onConfirm={handleDeleteConfirm}
                itemName={selectedParty?.name}
                itemType="party"
            />

            <BulkPartyModal
                isOpen={bulkModalOpen}
                onClose={() => setBulkModalOpen(false)}
                onSuccess={handleBulkCreate}
            />

            <BulkResultsModal
                isOpen={resultsModalOpen}
                onClose={() => setResultsModalOpen(false)}
                results={bulkResults}
            />
        </Box>
    );
}

export default PartyList;