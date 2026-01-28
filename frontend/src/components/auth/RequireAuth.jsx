import { useState, useEffect } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import authService from '../../services/authService';
import { LoadingOverlay } from '@mantine/core';

export function RequireAuth({ children }) {
    const location = useLocation();
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const token = localStorage.getItem('token');

    useEffect(() => {
        if (!token) {
            setLoading(false);
            return;
        }

        const checkUser = async () => {
            try {
                const userData = await authService.getUser();
                setUser(userData);
            } catch (error) {
                console.error("Auth check failed", error);
                // If fetch failed (e.g. 401), authService might have already redirected or not.
                // Assuming 401 interceptor handles logout.
            } finally {
                setLoading(false);
            }
        };

        checkUser();
    }, [token]);

    if (!token) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (loading) {
        return <LoadingOverlay visible={true} />;
    }

    // Logic for Organization Setup
    // If user is loaded but has no organization
    if (user && !user.organization) {
        // If we are not already at the setup page, redirect there
        if (location.pathname !== '/setup-organization') {
            return <Navigate to="/setup-organization" replace />;
        }
    }

    // If user HAS organization and tries to go to setup page, redirect to home
    if (user && user.organization && location.pathname === '/setup-organization') {
        return <Navigate to="/" replace />;
    }

    return children;
}
