import { useState } from 'react';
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
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

export function AuthenticationTitle() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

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

    const handleLogin = async (values) => {
        setLoading(true);
        setError(null);
        try {
            // Replace with your actual backend URL if different
            const response = await axios.post('http://127.0.0.1:8000/api/v1/auth/login/', values);
            // Store token/user data etc.
            console.log('Login success:', response.data);
            localStorage.setItem('token', response.data.key); // Assuming Token auth for now
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.non_field_errors?.[0] || 'Login failed. Please check your credentials.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const googleLogin = useGoogleLogin({
        onSuccess: async (tokenResponse) => {
            setLoading(true);
            try {
                const response = await axios.post('http://127.0.0.1:8000/api/v1/auth/google/', {
                    access_token: tokenResponse.access_token,
                });
                console.log('Google Login success:', response.data);
                localStorage.setItem('token', response.data.key);
                navigate('/');
            } catch (err) {
                setError(err.response?.data?.non_field_errors?.[0] || 'Google login failed.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        },
        onError: () => setError('Google Login Failed'),
    });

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
                        onClick={() => googleLogin()}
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
