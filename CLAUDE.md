# ListPilot — Project Conventions

## Stack

| Layer | Package | Version | Import Path |
|---|---|---|---|
| Runtime | Bun | latest | — |
| Framework | TanStack Start | beta | `@tanstack/react-start`, `@tanstack/react-start/plugin/vite` |
| Router | TanStack Router | latest | `@tanstack/react-router` |
| AI SDK | TanStack AI | alpha | `@tanstack/ai`, `@tanstack/ai-react`, `@tanstack/ai-gemini` |
| UI Components | Mantine | v8.x | `@mantine/core`, `@mantine/hooks` |
| CSS | Tailwind CSS | v4 | `@tailwindcss/vite` |
| ORM | Drizzle ORM | latest | `drizzle-orm`, `drizzle-orm/bun-sqlite` |
| Database | SQLite | bun:sqlite | `bun:sqlite` |
| Validation | Zod | latest | `zod` |
| Testing | Vitest | latest | `vitest` |
| Component Testing | Testing Library | latest | `@testing-library/react` |
| E2E Testing | Playwright | latest | `@playwright/test` |

## Commands

```bash
bun --bun vite dev          # Dev server (HMR workaround for issue #6034)
bun --bun vite build        # Production build
bun run .output/server/index.mjs  # Start production server
vitest run                  # Unit/integration tests
vitest                      # Watch mode
playwright test             # E2E tests
drizzle-kit generate        # Generate migrations
bun run db/migrate.ts       # Run migrations
bun run db/seed.ts          # Seed dev data
```

## Architecture Conventions

### Server Functions (TanStack Start)

Server functions use the builder pattern — NOT the old positional-argument syntax:

```typescript
// CORRECT — builder pattern
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

export const getList = createServerFn()
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    return findListById(db, data.id);
  });

// WRONG — old syntax, do NOT use
export const getList = createServerFn('GET', async (id: string) => { ... });
```

### Data Access — NO Repository Interfaces

Drizzle queries live as plain exported functions in `db/queries/<domain>.ts`. No repository interfaces, no classes, no DI container.

All query functions take the db instance as their first parameter for testability:

```typescript
// db/queries/lists.ts
import { db as defaultDb } from '../index';

export async function findListsByUser(db: DrizzleDB, userId: string) {
  return db.select().from(lists).where(eq(lists.userId, userId));
}
```

### AI Adapter — The One Sanctioned Abstraction

The AI adapter IS an interface. This is the only place we use the repository/interface pattern.
Types live in `src/ai/adapters/types.ts`, implementations in `src/ai/adapters/<sdk>-adapter.ts`.

```typescript
interface IChatAdapter {
  createStream(options: ChatStreamOptions): Response;
}

interface IChatClientAdapter {
  useChat(options: ChatHookOptions): ChatHookReturn;
}
```

### UI Conventions

- **Mantine** for all UI components (buttons, inputs, cards, modals, etc.)
- **Tailwind** for layout utilities only (flex, grid, spacing, responsive)
- Do NOT use Tailwind for colors, typography, or component-level styling — Mantine owns those
- `data-testid` on ALL interactive elements — hard requirement

```tsx
// CORRECT
<Button data-testid="create-list-btn" onClick={handleCreate}>
  Create List
</Button>

// WRONG — missing data-testid
<Button onClick={handleCreate}>Create List</Button>
```

### Vite Config

TanStack Start is a Vite plugin. The config uses `tanstackStart()` + `nitro()` + `tailwindcss()` + `viteReact()`:

```typescript
import { defineConfig } from 'vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import { nitro } from 'nitro/vite';
import tsconfigPaths from 'vite-tsconfig-paths';
import viteReact from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    nitro({ preset: 'bun', scanDirs: ['server'] }),
    tsconfigPaths({ projects: ['./tsconfig.json'] }),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
  ],
  optimizeDeps: {
    exclude: ['@node-rs/argon2'],
  },
});
```

### Server/Client Boundary

TanStack Start has an import-protection plugin that prevents server-only modules (`bun:sqlite`, `@node-rs/argon2`, `node:crypto`) from being bundled for the browser.

**Pattern:** Split modules that need both client and server access:
- `auth.ts` — Client-safe `createServerFn` wrappers with lazy `import()` for server-only deps
- `auth.server.ts` — All server-only logic (password hashing, session crypto)

Server functions in `src/server/*.ts` use `createServerFn()` and are safe to import from client code.

### Nitro API Routes

Nitro routes live in `server/routes/` (separate from TanStack Start file-based routes in `src/routes/`). File naming convention: `chat.post.ts` → `POST /api/chat`.

**Important:** Nitro does NOT auto-discover routes without `scanDirs: ['server']` in the vite config.

### Testing

- `createTestDb()` — in-memory SQLite for isolated DB tests
- `seedTestUser()` — creates a user with known credentials
- `seedTestLists()` — creates sample lists/items for a user
- Stub adapter for deterministic E2E tests (no real LLM calls)
- Use `happy-dom` (not `jsdom`) in vitest.config.ts — jsdom 28 is incompatible with Bun

### File Structure

```
listpilot/
  src/
    routes/           # TanStack Router file-based routes
    components/       # React components
    ai/
      adapters/       # IChatAdapter interface + implementations
        types.ts
        tanstack-ai-adapter.ts
      tools/          # Server tool definitions
      system-prompt.ts
    server/           # Server functions (createServerFn)
    lib/
      auth.ts         # Client-safe auth wrappers
      auth.server.ts  # Server-only auth logic
      session.ts      # Session cookie encrypt/decrypt
    router.tsx        # TanStack Router setup
    styles.css        # Global styles (Tailwind import)
  server/
    routes/
      api/            # Nitro API routes (e.g., chat.post.ts)
  db/
    schema.ts         # Drizzle table definitions
    index.ts          # DB connection + createTestDb
    migrate.ts        # Migration runner
    seed.ts           # Dev seed data
    queries/          # Plain query functions
      users.ts
      lists.ts
      items.ts
      conversations.ts
      messages.ts
    migrations/       # Generated by drizzle-kit
  tests/
    setup.ts          # Vitest setup (jest-dom matchers)
    e2e/              # Playwright tests
```
