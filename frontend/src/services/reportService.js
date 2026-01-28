import api from './api';

const reportService = {
    getProfitLoss: async (startDate, endDate) => {
        const params = {};
        if (startDate) params.start_date = startDate;
        if (endDate) params.end_date = endDate;
        const response = await api.get('/reports/profit-loss/', { params });
        return response.data;
    },

    getItemWiseProfitLoss: async (startDate, endDate) => {
        const params = {};
        if (startDate) params.start_date = startDate;
        if (endDate) params.end_date = endDate;
        const response = await api.get('/reports/profit-loss-by-item/', { params });
        return response.data;
    },

    getBillWiseProfitLoss: async (startDate, endDate) => {
        const params = {};
        if (startDate) params.start_date = startDate;
        if (endDate) params.end_date = endDate;
        const response = await api.get('/reports/profit-loss-by-invoice/', { params });
        return response.data;
    }
};

export default reportService;
