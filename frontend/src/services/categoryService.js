import api from './api';

const categoryService = {
    // Get all categories
    getCategories: async (search = '') => {
        const params = search ? { search } : {};
        const response = await api.get('/categories/', { params });
        return response.data;
    },

    // Get single category
    getCategory: async (id) => {
        const response = await api.get(`/categories/${id}/`);
        return response.data;
    },

    // Create new category
    createCategory: async (categoryData) => {
        const response = await api.post('/categories/', categoryData);
        return response.data;
    },

    // Update category
    updateCategory: async (id, categoryData) => {
        const response = await api.put(`/categories/${id}/`, categoryData);
        return response.data;
    },

    // Delete category
    deleteCategory: async (id) => {
        const response = await api.delete(`/categories/${id}/`);
        return response.data;
    },

    // Bulk create categories
    bulkCreateCategories: async (categoriesData) => {
        const response = await api.post('/categories/bulk/', { categories: categoriesData });
        return response.data;
    },
};

export default categoryService;
