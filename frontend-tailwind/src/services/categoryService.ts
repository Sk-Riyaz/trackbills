import api from './api';

export interface Category {
    id: number;
    name: string;
    description?: string;
}

export interface CategoryInput {
    name: string;
    description?: string;
}

const categoryService = {
    // Get all categories
    getCategories: async (search: string = '') => {
        const params = search ? { search } : {};
        const response = await api.get('/categories/', { params });
        return response.data;
    },

    // Get single category
    getCategory: async (id: number) => {
        const response = await api.get(`/categories/${id}/`);
        return response.data;
    },

    // Create new category
    createCategory: async (categoryData: CategoryInput) => {
        const response = await api.post('/categories/', categoryData);
        return response.data;
    },

    // Update category
    updateCategory: async (id: number, categoryData: CategoryInput) => {
        const response = await api.put(`/categories/${id}/`, categoryData);
        return response.data;
    },

    // Delete category
    deleteCategory: async (id: number) => {
        const response = await api.delete(`/categories/${id}/`);
        return response.data;
    },

    // Bulk create categories
    bulkCreateCategories: async (categoriesData: CategoryInput[]) => {
        const response = await api.post('/categories/bulk/', { categories: categoriesData });
        return response.data;
    },
};

export default categoryService;
