import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import partyService from '../services/partyService';
import './PartyList.css';

function PartyList() {
    const [parties, setParties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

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

    const handleDelete = async (id, name) => {
        if (window.confirm(`Are you sure you want to delete "${name}"?`)) {
            try {
                await partyService.deleteParty(id);
                fetchParties(searchTerm);
            } catch (err) {
                alert('Failed to delete party: ' + (err.response?.data?.detail || err.message));
            }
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
            <div className="party-header">
                <h1>Parties Management</h1>
                <Link to="/parties/new" className="btn btn-primary">
                    + Add New Party
                </Link>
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
                                        <Link to={`/parties/${party.id}`} className="btn btn-sm btn-info">
                                            View
                                        </Link>
                                        <Link to={`/parties/${party.id}/edit`} className="btn btn-sm btn-warning">
                                            Edit
                                        </Link>
                                        <button
                                            onClick={() => handleDelete(party.id, party.name)}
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
        </div>
    );
}

export default PartyList;
