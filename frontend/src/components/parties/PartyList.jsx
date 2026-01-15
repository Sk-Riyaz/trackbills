import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import partyService from '../../services/partyService.js';
import PartyViewModal from './PartyViewModal.jsx';
import DeleteConfirmationModal from '../commons/DeleteConfirmationModal.jsx';
import BulkPartyModal from './BulkPartyModal.jsx';
import BulkResultsModal from '../commons/BulkResultsModal.jsx';
import './PartyList.css';

function PartyList() {
    const [parties, setParties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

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

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading parties...</p>
            </div>
        );
    }

    return (
        <div className="party-list-container">
            {/* Section Header with CRUD Buttons */}
            <div className="section-header">
                <div className="section-title">
                    <h1>👥 Parties</h1>
                    <p className="section-subtitle">Manage your customers and suppliers</p>
                </div>
                <div className="section-actions">
                    <Link to="/parties/new" className="btn btn-create">
                        <span className="btn-icon">➕</span>
                        Add Party
                    </Link>
                    <button onClick={() => setBulkModalOpen(true)} className="btn btn-bulk">
                        <span className="btn-icon">📝</span>
                        Bulk Add
                    </button>
                    <button className="btn btn-secondary">
                        <span className="btn-icon">📥</span>
                        Import
                    </button>
                    <button className="btn btn-secondary">
                        <span className="btn-icon">📤</span>
                        Export
                    </button>
                </div>
            </div>

            <div className="search-bar">
                <form onSubmit={handleSearch}>
                    <input
                        type="text"
                        placeholder="Search by name, contact, or email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="search-input"
                    />
                    <button type="submit" className="btn btn-search">Search</button>
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => {
                            setSearchTerm('');
                            fetchParties('');
                        }}
                    >
                        Clear
                    </button>
                </form>
            </div>

            {error && (
                <div className="alert alert-error">
                    <strong>Error:</strong> {error}
                </div>
            )}

            {parties.length === 0 ? (
                <div className="empty-state">
                    <h3>No parties found</h3>
                    <p>Start by adding your first customer or supplier</p>
                    <Link to="/parties/new" className="btn btn-primary">
                        + Add Party
                    </Link>
                </div>
            ) : (
                <div className="party-table-container">
                    <table className="party-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Contact</th>
                                <th>Balance</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {parties.map((party) => (
                                <tr key={party.id}>
                                    <td>
                                        <strong>{party.name}</strong>
                                        {party.email && <div className="text-muted">{party.email}</div>}
                                    </td>
                                    <td>{party.contact_no || '-'}</td>
                                    <td className={party.balance >= 0 ? 'text-success' : 'text-danger'}>
                                        ₹{Math.abs(party.balance).toFixed(2)}
                                    </td>
                                    <td>
                                        <span className={`badge ${party.balance > 0 ? 'badge-success' : party.balance < 0 ? 'badge-danger' : 'badge-secondary'}`}>
                                            {party.balance_status}
                                        </span>
                                    </td>
                                    <td className="actions">
                                        <button
                                            onClick={() => handleView(party)}
                                            className="btn btn-sm btn-info"
                                        >
                                            View
                                        </button>
                                        <Link to={`/parties/${party.id}/edit`} className="btn btn-sm btn-warning">
                                            Edit
                                        </Link>
                                        <button
                                            onClick={() => handleDeleteClick(party)}
                                            className="btn btn-sm btn-danger"
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="party-footer">
                <p>Total Parties: {parties.length}</p>
            </div>

            {/* Modals */}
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
        </div>
    );
}

export default PartyList;

