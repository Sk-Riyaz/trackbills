import api from './api';

const authService = {
    getUser: async () => {
        const response = await api.get('/auth/user/');
        return response.data;
    },

    logout: async () => {
        try {
            await api.post('/auth/logout/');
        } catch (error) {
            console.error("Logout failed", error);
        } finally {
            localStorage.removeItem('token');
            window.location.href = '/login';
        }
    }
};

export default authService;
