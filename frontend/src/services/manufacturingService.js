import api from './api';

const manufacturingService = {
    manufactureItem: async (productId, quantity) => {
        try {
            const response = await api.post('/manufacture/', {
                finished_product_id: productId,
                quantity: quantity,
            });
            return response.data;
        } catch (error) {
            throw error;
        }
    },
};

export default manufacturingService;

