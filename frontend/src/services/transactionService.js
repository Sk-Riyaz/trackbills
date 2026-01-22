import api from './api';

const transactionService = {
    getTransactions: async (params = {}) => {
        const response = await api.get('/transactions/', { params });
        return response.data;
    },

    getTransaction: async (id) => {
        const response = await api.get(`/transactions/${id}/`);
        return response.data;
    },

    createTransaction: async (data) => {
        const response = await api.post('/transactions/', data);
        return response.data;
    },

    updateTransaction: async (id, data) => {
        const response = await api.put(`/transactions/${id}/`, data);
        return response.data;
    },

    deleteTransaction: async (id) => {
        // We use soft delete for transactions
        const response = await api.post(`/transactions/${id}/soft_delete/`);
        return response.data;
    },

    getTransactionStats: async () => {
        const response = await api.get('/transactions/stats/');
        return response.data;
    },

    getTransactionsByItem: async (itemId, params = {}) => {
        const response = await api.get('/transactions/', { params: { ...params, transaction_items__item: itemId } });
        return response.data;
    },

    getStockLedgerEventsByItem: async (itemId, params = {}) => {
        const response = await api.get('/transactions/stock_ledger_events/', { params: { ...params, item_id: itemId } });
        return response.data;
    }
};

export default transactionService;
