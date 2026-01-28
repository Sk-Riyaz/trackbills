import { useState } from 'react';
import {
    TextInput,
    Paper,
    Title,
    Container,
    Button,
    Stack,
    Alert,
} from '@mantine/core';
import { IconBuildingSkyscraper, IconAlertCircle } from '@tabler/icons-react';
import { useForm } from '@mantine/form';
import api from '../../services/api'; // Use our configured api instance
import { useNavigate } from 'react-router-dom';

export function OrganizationSetup() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const form = useForm({
        initialValues: {
            name: '',
            address: '',
            tax_id: '',
        },
        validate: {
            name: (val) => (val.length < 2 ? 'Organization name must be at least 2 characters' : null),
        },
    });

    const handleSubmit = async (values) => {
        setLoading(true);
        setError(null);
        try {
            await api.post('/organizations/', values);
            // After successful creation, redirect to dashboard
            // We might need to refresh the user profile in context, but for now a redirect/reload works
            window.location.href = '/';
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to create organization.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Container size={420} my={40}>
            <Title ta="center" className="mantine-font-header">
                Setup Your Organization
            </Title>

            <Paper withBorder shadow="md" p={30} mt={30} radius="md">
                {error && (
                    <Alert icon={<IconAlertCircle size={16} />} title="Error" color="red" mb="md">
                        {error}
                    </Alert>
                )}

                <form onSubmit={form.onSubmit(handleSubmit)}>
                    <Stack>
                        <TextInput
                            label="Organization Name"
                            placeholder="My Company Ltd."
                            required
                            leftSection={<IconBuildingSkyscraper size={16} />}
                            {...form.getInputProps('name')}
                        />
                        <TextInput
                            label="Address"
                            placeholder="123 Business St, City"
                            {...form.getInputProps('address')}
                        />
                        <TextInput
                            label="Tax ID / GSTIN"
                            placeholder="TAX123456"
                            {...form.getInputProps('tax_id')}
                        />

                        <Button fullWidth mt="xl" type="submit" loading={loading} color="blue">
                            Create Organization
                        </Button>
                    </Stack>
                </form>
            </Paper>
        </Container>
    );
}
