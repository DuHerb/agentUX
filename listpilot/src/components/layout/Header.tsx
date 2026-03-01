import { Group, Title, Button, ActionIcon } from '@mantine/core';
import { useNavigate } from '@tanstack/react-router';
import { logoutFn } from '../../lib/auth';

interface HeaderProps {
  username?: string;
  onToggleChat?: () => void;
  chatOpen?: boolean;
}

export function Header({ username, onToggleChat, chatOpen }: HeaderProps) {
  const navigate = useNavigate();

  async function handleLogout() {
    await logoutFn();
    navigate({ to: '/login' });
  }

  return (
    <Group justify="space-between" h="100%" px="md">
      <Title order={3} data-testid="app-title">
        ListPilot
      </Title>
      <Group>
        {onToggleChat && (
          <ActionIcon
            variant={chatOpen ? 'filled' : 'default'}
            size="lg"
            onClick={onToggleChat}
            data-testid="toggle-chat-btn"
            aria-label="Toggle chat"
          >
            💬
          </ActionIcon>
        )}
        {username && (
          <Button
            variant="subtle"
            size="sm"
            onClick={handleLogout}
            data-testid="logout-btn"
          >
            Logout ({username})
          </Button>
        )}
      </Group>
    </Group>
  );
}
