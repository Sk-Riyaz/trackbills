import api from './api';

const partyService = {
    // Get all parties
    getParties: async (search = '') => {
        const params = search ? { search } : {};
        const response = await api.get('/parties/', { params });
        return response.data;
    },

    // Get single party
    getParty: async (id) => {
        const response = await api.get(`/parties/${id}/`);
        return response.data;
    },

    // Create new party
    createParty: async (partyData) => {
        const response = await api.post('/parties/', partyData);
        return response.data;
    },

    // Update party
    updateParty: async (id, partyData) => {
        const response = await api.put(`/parties/${id}/`, partyData);
        return response.data;
    },

    // Delete party
    deleteParty: async (id) => {
        const response = await api.delete(`/parties/${id}/`);
        return response.data;
    },

    // Get parties with balance
    getPartiesWithBalance: async () => {
        const response = await api.get('/parties/with_balance/');
        return response.data;
    },

    // Bulk create parties
    bulkCreateParties: async (partiesData) => {
        const response = await api.post('/parties/bulk/', { parties: partiesData });
        return response.data;
    },
};

export default partyService;
