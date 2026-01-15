import api from './api';

const unitService = {
    // Get all units
    getUnits: async (search = '') => {
        const params = search ? { search } : {};
        const response = await api.get('/units/', { params });
        return response.data;
    },

    // Get single unit
    getUnit: async (id) => {
        const response = await api.get(`/units/${id}/`);
        return response.data;
    },

    // Create new unit
    createUnit: async (unitData) => {
        const response = await api.post('/units/', unitData);
        return response.data;
    },

    // Update unit
    updateUnit: async (id, unitData) => {
        const response = await api.put(`/units/${id}/`, unitData);
        return response.data;
    },

    // Delete unit
    deleteUnit: async (id) => {
        const response = await api.delete(`/units/${id}/`);
        return response.data;
    },

    // Bulk create units
    bulkCreateUnits: async (unitsData) => {
        const response = await api.post('/units/bulk/', { units: unitsData });
        return response.data;
    },
};

export default unitService;
