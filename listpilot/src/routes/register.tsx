import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { TextInput, PasswordInput, Button, Paper, Title, Text, Anchor, Stack } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useState } from 'react';
import { registerFn } from '../lib/auth';

export const Route = createFileRoute('/register')({
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm({
    initialValues: {
      username: '',
      password: '',
      confirmPassword: '',
    },
    validate: {
      username: (v) => (v.length < 3 ? 'Username must be at least 3 characters' : null),
      password: (v) => (v.length < 6 ? 'Password must be at least 6 characters' : null),
      confirmPassword: (v, values) =>
        v !== values.password ? 'Passwords do not match' : null,
    },
  });

  async function handleSubmit(values: typeof form.values) {
    setLoading(true);
    setError(null);
    try {
      const result = await registerFn({
        data: { username: values.username, password: values.password },
      });
      if ('error' in result && result.error) {
        setError(result.error);
      } else {
        navigate({ to: '/' });
      }
    } catch {
      setError('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <Paper shadow="md" p="xl" className="w-full max-w-md">
        <Title order={2} ta="center" mb="md" data-testid="register-title">
          Create Account
        </Title>

        {error && (
          <Text c="red" size="sm" ta="center" mb="md" data-testid="register-error">
            {error}
          </Text>
        )}

        <form onSubmit={form.onSubmit(handleSubmit)} data-testid="register-form">
          <Stack>
            <TextInput
              label="Username"
              placeholder="Choose a username"
              data-testid="register-username"
              {...form.getInputProps('username')}
            />
            <PasswordInput
              label="Password"
              placeholder="Choose a password"
              data-testid="register-password"
              {...form.getInputProps('password')}
            />
            <PasswordInput
              label="Confirm Password"
              placeholder="Confirm your password"
              data-testid="register-confirm-password"
              {...form.getInputProps('confirmPassword')}
            />
            <Button
              type="submit"
              fullWidth
              loading={loading}
              data-testid="register-submit"
            >
              Register
            </Button>
          </Stack>
        </form>

        <Text ta="center" mt="md" size="sm">
          Already have an account?{' '}
          <Anchor href="/login" data-testid="register-login-link">
            Login
          </Anchor>
        </Text>
      </Paper>
    </div>
  );
}
