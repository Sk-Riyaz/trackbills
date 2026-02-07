import api from './api';
import { type Category } from './categoryService';
import { type Unit } from './unitService';

export interface Item {
    id: number;
    name: string;
    code?: string;
    description?: string;
    hsn_sac_code?: string;
    tax_rate?: number;
    purchase_price?: number;
    sale_price?: number;
    current_stock?: number;
    min_stock_qty?: number;
    unit?: Unit;
    categories?: Category[];
    unit_id?: number;
    category_ids?: number[];
    is_active?: boolean;
}

export interface ItemInput {
    name: string;
    code?: string;
    description?: string;
    hsn_sac_code?: string;
    tax_rate?: number;
    purchase_price?: number;
    sale_price?: number;
    current_stock?: number;
    min_stock_qty?: number;
    unit_id?: number | null;
    category_ids?: number[];
    is_active?: boolean;
}

const itemService = {
    // Get all items
    getItems: async (search: string = '') => {
        const params = search ? { search } : {};
        const response = await api.get('/items/', { params });
        return response.data;
    },

    // Get single item
    getItem: async (id: number) => {
        const response = await api.get(`/items/${id}/`);
        return response.data;
    },

    // Create new item
    createItem: async (itemData: ItemInput) => {
        const response = await api.post('/items/', itemData);
        return response.data;
    },

    // Update item
    updateItem: async (id: number, itemData: ItemInput) => {
        const response = await api.put(`/items/${id}/`, itemData);
        return response.data;
    },

    // Delete item
    deleteItem: async (id: number) => {
        const response = await api.delete(`/items/${id}/`);
        return response.data;
    },

    // Get low stock items
    getLowStock: async () => {
        const response = await api.get('/items/low_stock/');
        return response.data;
    },

    // Bulk create/update items
    bulkCreateItems: async (payload: any) => {
        const response = await api.post('/items/bulk/', payload);
        return response.data;
    },

    // Get batches for an item
    getItemBatches: async (itemId: number) => {
        const response = await api.get(`/items/${itemId}/batches/`);
        return response.data;
    },
};

export default itemService;
