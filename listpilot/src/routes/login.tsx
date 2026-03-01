import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { TextInput, PasswordInput, Button, Paper, Title, Text, Anchor, Stack } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useState } from 'react';
import { loginFn } from '../lib/auth';

export const Route = createFileRoute('/login')({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm({
    initialValues: {
      username: '',
      password: '',
    },
    validate: {
      username: (v) => (v.length === 0 ? 'Username is required' : null),
      password: (v) => (v.length === 0 ? 'Password is required' : null),
    },
  });

  async function handleSubmit(values: typeof form.values) {
    setLoading(true);
    setError(null);
    try {
      const result = await loginFn({
        data: { username: values.username, password: values.password },
      });
      if ('error' in result && result.error) {
        setError(result.error);
      } else {
        navigate({ to: '/' });
      }
    } catch {
      setError('Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <Paper shadow="md" p="xl" className="w-full max-w-md">
        <Title order={2} ta="center" mb="md" data-testid="login-title">
          Welcome Back
        </Title>

        {error && (
          <Text c="red" size="sm" ta="center" mb="md" data-testid="login-error">
            {error}
          </Text>
        )}

        <form onSubmit={form.onSubmit(handleSubmit)} data-testid="login-form">
          <Stack>
            <TextInput
              label="Username"
              placeholder="Enter your username"
              data-testid="login-username"
              {...form.getInputProps('username')}
            />
            <PasswordInput
              label="Password"
              placeholder="Enter your password"
              data-testid="login-password"
              {...form.getInputProps('password')}
            />
            <Button
              type="submit"
              fullWidth
              loading={loading}
              data-testid="login-submit"
            >
              Login
            </Button>
          </Stack>
        </form>

        <Text ta="center" mt="md" size="sm">
          Don't have an account?{' '}
          <Anchor href="/register" data-testid="login-register-link">
            Register
          </Anchor>
        </Text>
      </Paper>
    </div>
  );
}
