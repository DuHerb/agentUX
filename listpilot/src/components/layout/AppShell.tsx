import { AppShell as MantineAppShell } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { Header } from './Header';
import type { ReactNode } from 'react';

interface AppShellProps {
  username?: string;
  children: ReactNode;
  aside?: ReactNode;
}

export function AppShell({ username, children, aside }: AppShellProps) {
  const [chatOpen, { toggle: toggleChat }] = useDisclosure(false);

  return (
    <MantineAppShell
      header={{ height: 60 }}
      aside={
        aside && chatOpen
          ? { width: 380, breakpoint: 'sm', collapsed: { mobile: !chatOpen } }
          : undefined
      }
      padding="md"
    >
      <MantineAppShell.Header>
        <Header
          username={username}
          onToggleChat={aside ? toggleChat : undefined}
          chatOpen={chatOpen}
        />
      </MantineAppShell.Header>

      <MantineAppShell.Main>{children}</MantineAppShell.Main>

      {aside && chatOpen && (
        <MantineAppShell.Aside p="md" data-testid="chat-aside">
          {aside}
        </MantineAppShell.Aside>
      )}
    </MantineAppShell>
  );
}
