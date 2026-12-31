import { useState, useEffect } from 'react';
import {
    TextInput,
    PasswordInput,
    Checkbox,
    Anchor,
    Paper,
    Title,
    Text,
    Container,
    Group,
    Button,
    Divider,
    Stack,
    Alert,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { useGoogleLogin } from '@react-oauth/google';
import { IconBrandGoogle, IconAlertCircle } from '@tabler/icons-react';
import api from '../../services/api';
import { useNavigate } from 'react-router-dom';
import { SocialLogin } from '@capgo/capacitor-social-login';
import { Capacitor } from '@capacitor/core';

export function AuthenticationTitle() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

    const form = useForm({
        initialValues: {
            username: '',
            password: '',
        },
        validate: {
            username: (val) => (val.length <= 1 ? 'Username should include at least 2 characters' : null),
            password: (val) => (val.length <= 1 ? 'Password should include at least 2 characters' : null),
        },
    });

    // Initialize SocialLogin for native platforms
    useEffect(() => {
        console.log('Using Google Client ID:', GOOGLE_CLIENT_ID);
        if (Capacitor.isNativePlatform()) {
            SocialLogin.initialize({
                google: {
                    webClientId: GOOGLE_CLIENT_ID,
                    iosClientId: '', // Add iOS client ID if needed later
                },
            }).catch(err => console.error('SocialLogin initialize error:', err));
        }
    }, [GOOGLE_CLIENT_ID]);

    const handleLogin = async (values) => {
        setLoading(true);
        setError(null);
        try {
            const response = await api.post('/auth/login/', values);
            // Store token/user data etc.
            localStorage.setItem('token', response.data.key); // Assuming Token auth for now
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.non_field_errors?.[0] || 'Login failed. Please check your credentials.');
        } finally {
            setLoading(false);
        }
    };

    const processGoogleToken = async (accessToken) => {
        setLoading(true);
        try {
            const url = '/auth/google/';
            console.log('Sending token to backend:', url, { access_token: accessToken });
            const response = await api.post(url, {
                access_token: accessToken,
            });
            console.log('Backend authentication successful:', response.data);
            localStorage.setItem('token', response.data.key);
            navigate('/');
        } catch (err) {
            console.error('Backend Google auth failed:', err);
            console.error('Error details:', err.response?.data);
            setError(err.response?.data?.non_field_errors?.[0] || 'Google login failed.');
        } finally {
            setLoading(false);
        }
    };

    // Web-based Google Login
    const webGoogleLogin = useGoogleLogin({
        onSuccess: async (tokenResponse) => {
            console.log('Web Google login success:', tokenResponse);
            processGoogleToken(tokenResponse.access_token);
        },
        onError: (err) => {
            console.error('Web Google Login Failed:', err);
            setError('Google Login Failed');
        },
        flow: 'implicit',
    });

    const handleGoogleClick = async () => {
        console.log('Google login button clicked');
        if (Capacitor.isNativePlatform()) {
            try {
                // Native login flow
                const result = await SocialLogin.login({
                    provider: 'google',
                    // Default scopes (email, profile) are sufficient and don't require MainActivity mods
                });
                console.log('Native Google login result:', result);

                // Usually returns result.accessToken or result.idToken. 
                // Check response structure. Assuming accessToken for now matching backend expectation.
                // Note: Google Identity Services (native) usually returns idToken as primary proof.
                // If backend needs ID token, sending accessToken might require change.
                // But let's try sending what we get.
                const token = result.result.accessToken?.token || result.result.idToken || result.result.accessToken;

                if (token) {
                    processGoogleToken(token);
                } else {
                    console.error('No token found in native login result:', result);
                    setError('Native Google Login failed to retrieve token');
                }
            } catch (err) {
                console.error('Native Google Login failed:', err);
                setError('Google Login failed (Native)');
            }
        } else {
            // Web login flow
            webGoogleLogin();
        }
    };

    return (
        <Container size={420} my={40}>
            <Title ta="center" className="mantine-font-header">
                Welcome back to TrackBills
            </Title>
            <Text c="dimmed" size="sm" ta="center" mt={5}>
                Do not have an account yet?{' '}
                <Anchor size="sm" component="button">
                    Create account
                </Anchor>
            </Text>

            <Paper withBorder shadow="md" p={30} mt={30} radius="md">
                {error && (
                    <Alert icon={<IconAlertCircle size={16} />} title="Error" color="red" mb="md">
                        {error}
                    </Alert>
                )}

                <Group grow mb="md" mt="md">
                    <Button
                        leftSection={<IconBrandGoogle size={16} />}
                        variant="default"
                        color="gray"
                        onClick={handleGoogleClick}
                    >
                        Google
                    </Button>
                </Group>

                <Divider label="Or continue with email" labelPosition="center" my="lg" />

                <form onSubmit={form.onSubmit((values) => handleLogin(values))}>
                    <TextInput
                        label="Username"
                        placeholder="Your username"
                        required
                        {...form.getInputProps('username')}
                    />
                    <PasswordInput
                        label="Password"
                        placeholder="Your password"
                        required
                        mt="md"
                        {...form.getInputProps('password')}
                    />

                    <Group justify="space-between" mt="lg">
                        <Checkbox label="Remember me" />
                        <Anchor component="button" size="sm">
                            Forgot password?
                        </Anchor>
                    </Group>

                    <Button fullWidth mt="xl" type="submit" loading={loading} color="blue">
                        Sign in
                    </Button>
                </form>
            </Paper>
        </Container>
    );
}
