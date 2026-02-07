import api from './api';

export interface Unit {
    id: number;
    name: string;
    short_name?: string;
    is_editable?: boolean;
    is_deletable?: boolean;
}

export interface UnitInput {
    name: string;
    short_name?: string;
}

const unitService = {
    // Get all units
    getUnits: async (search: string = '') => {
        const params = search ? { search } : {};
        const response = await api.get('/units/', { params });
        return response.data;
    },

    // Get single unit
    getUnit: async (id: number) => {
        const response = await api.get(`/units/${id}/`);
        return response.data;
    },

    // Create new unit
    createUnit: async (unitData: UnitInput) => {
        const response = await api.post('/units/', unitData);
        return response.data;
    },

    // Update unit
    updateUnit: async (id: number, unitData: UnitInput) => {
        const response = await api.put(`/units/${id}/`, unitData);
        return response.data;
    },

    // Delete unit
    deleteUnit: async (id: number) => {
        const response = await api.delete(`/units/${id}/`);
        return response.data;
    },

    // Bulk create units
    bulkCreateUnits: async (unitsData: UnitInput[]) => {
        const response = await api.post('/units/bulk/', { units: unitsData });
        return response.data;
    },
};

export default unitService;
