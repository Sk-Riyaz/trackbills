import api from './api';

const itemService = {
    // Get all items
    getItems: async (search = '') => {
        const params = search ? { search } : {};
        const response = await api.get('/items/', { params });
        return response.data;
    },

    // Get single item
    getItem: async (id) => {
        const response = await api.get(`/items/${id}/`);
        return response.data;
    },

    // Create new item
    createItem: async (itemData) => {
        const response = await api.post('/items/', itemData);
        return response.data;
    },

    // Update item
    updateItem: async (id, itemData) => {
        const response = await api.put(`/items/${id}/`, itemData);
        return response.data;
    },

    // Delete item
    deleteItem: async (id) => {
        const response = await api.delete(`/items/${id}/`);
        return response.data;
    },

    // Get low stock items
    getLowStock: async () => {
        const response = await api.get('/items/low_stock/');
        return response.data;
    },

    // Bulk create/update items
    bulkCreateItems: async (payload) => {
        const response = await api.post('/items/bulk/', payload);
        return response.data;
    },

    // Get batches for an item
    getItemBatches: async (itemId) => {
        const response = await api.get(`/items/${itemId}/batches/`);
        return response.data;
    },
};

export default itemService;
