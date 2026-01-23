import api from './api';

const manufacturingService = {
    manufactureItem: async (productId, quantity, productionDate) => {
        try {
            const response = await api.post('/manufacture/', {
                finished_product_id: productId,
                quantity: quantity,
                production_date: productionDate,
            });
            return response.data;
        } catch (error) {
            throw error;
        }
    },

    deleteProductionOrder: async (productionOrderId) => {
        try {
            const response = await api.delete(`/production-orders/${productionOrderId}/`);
            return response.data;
        } catch (error) {
            throw error;
        }
    },
};

export default manufacturingService;
