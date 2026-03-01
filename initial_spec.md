# ListPilot — Design Specification

## Project Overview

ListPilot is a multi-user shopping/errand list manager with an AI chat assistant. The project serves as a prototype for **agent-driven UI manipulation** — giving an AI agent semantic awareness of visible UI components and predefined actions to manipulate them, inspired by CopilotKit's `useCopilotReadable` / `useCopilotAction` patterns.

The project is split into two phases:

- **Phase 1:** Functional list app with AI chat that can create lists, add/remove items via server-side tool calls
- **Phase 2:** Add a component context and action layer — the agent can highlight items, scroll to elements, expand/collapse lists, and trigger other predefined UI actions

### Design Principle: SDK-Agnostic Agent Layer

The Phase 2 agent context/action system (the `useAgentReadable` / `useAgentAction` hooks and the registry) is designed as a **standalone abstraction** that does not depend on any specific AI SDK. TanStack AI is the concrete implementation for this prototype, but the registry, hooks, and action definitions are wired to TanStack AI through a thin adapter interface. This means the same component-level registrations could be backed by:

- Vercel AI SDK (`useChat` + tool streaming)
- CopilotKit (`useCopilotReadable` / `useCopilotAction` — nearly 1:1 mapping)
- A homerolled solution (direct Anthropic/OpenAI SDK + custom SSE transport)
- AG-UI protocol or any future standard

The adapter boundary lives in `ai/adapters/` and handles two concerns: (1) converting registered readables into context the LLM can see (system prompt injection, tool descriptions, etc.), and (2) converting registered actions into whatever tool/function-call format the SDK expects.

---

## Tech Stack

| Layer | Choice | Notes |
|---|---|---|
| Runtime | Bun | Package manager, runtime, and test runner. Requires React 19. |
| Framework | TanStack Start (beta) | SSR, server functions, file-based routing via TanStack Router. Nitro with `preset: "bun"` for production. |
| AI SDK | TanStack AI (alpha) | `@tanstack/ai`, `@tanstack/ai-react`, `@tanstack/ai-anthropic` |
| LLM Provider | Anthropic (Claude) | Via TanStack AI's Anthropic adapter |
| UI Components | Mantine v7 | Full component library, works with any React framework. No Next.js CLI assumptions. |
| CSS | Tailwind CSS v4 | Utility-first |
| ORM | Drizzle ORM | Type-safe, lightweight, supports SQLite → Postgres migration |
| Database | SQLite (via bun:sqlite) | Native Bun SQLite driver. Abstracted for future swap. |
| Auth | Custom session-based | Minimal cookie sessions, no external provider |
| Drag & Drop | @dnd-kit/core | Or pragmatic-drag-and-drop, TBD at implementation |
| Testing (unit/integration) | Vitest | Repository tests, tool tests, adapter tests, hook tests |
| Testing (component) | Vitest + @testing-library/react | Component render + interaction tests |
| Testing (E2E) | Playwright | Full browser automation for verification loops |

### Bun Configuration

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import { nitro } from 'nitro/vite';
import viteReact from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    tanstackStart(),
    nitro({ preset: 'bun' }),
    tailwindcss(),
    viteReact(),
  ],
});
```

```json
// package.json scripts
{
  "scripts": {
    "dev": "bun --bun vite dev",
    "build": "bun --bun vite build",
    "start": "bun run .output/server/index.mjs",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "test:all": "vitest run && playwright test",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "bun run db/migrate.ts",
    "db:seed": "bun run db/seed.ts"
  }
}
```

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                   Browser (React)                    │
│  ┌──────────────────────┬────────────────────────┐  │
│  │   List Manager UI    │   Chat Sidebar (Panel)  │  │
│  │                      │                         │  │
│  │  ┌───────────────┐   │   useChat() hook        │  │
│  │  │ Shopping Lists │   │   ┌─────────────────┐  │  │
│  │  │  - Groceries   │   │   │ Message stream  │  │  │
│  │  │  - Hardware    │   │   │ Tool results    │  │  │
│  │  │  - Clothing    │   │   │ UI actions ◄────┼──┼──┤ Phase 2
│  │  └───────────────┘   │   └─────────────────┘  │  │
│  │                      │                         │  │
│  │  Phase 2:            │                         │  │
│  │  useAgentReadable()  │                         │  │
│  │  useAgentAction()    │                         │  │
│  └──────────────────────┴────────────────────────┘  │
└───────────────────┬─────────────────────────────────┘
                    │ SSE Stream / Server Functions
┌───────────────────▼─────────────────────────────────┐
│              TanStack Start Server                   │
│                                                      │
│  API Routes:                                         │
│    POST /api/chat     → TanStack AI chat() + stream  │
│    (CRUD via server functions for lists/items)       │
│                                                      │
│  TanStack AI:                                        │
│    anthropicText() adapter                           │
│    toolDefinition() → server tools for CRUD          │
│    toolDefinition() → client tools for UI (Phase 2)  │
│                                                      │
│  Drizzle ORM → SQLite                               │
└──────────────────────────────────────────────────────┘
```

### AI SDK Adapter Interface

The chat and tool system is accessed through an adapter abstraction. TanStack AI is the default implementation.

```typescript
// ai/adapters/types.ts

/** Server-side tool that performs data operations */
interface AgentServerTool {
  name: string;
  description: string;
  inputSchema: z.ZodType<any>;
  outputSchema: z.ZodType<any>;
  execute: (input: any) => Promise<any>;
}

/** Client-side tool that performs UI operations (Phase 2) */
interface AgentClientTool {
  name: string;
  description: string;
  inputSchema: z.ZodType<any>;
  execute: (input: any) => void | Promise<void>;
}

/** What the adapter must implement on the server */
interface IChatAdapter {
  /** Create a streaming chat response from messages + tools */
  createStream(options: {
    messages: AdapterMessage[];
    systemPrompt: string;
    serverTools: AgentServerTool[];
    clientTools?: AgentClientTool[];    // Phase 2
    conversationId?: string;
  }): Response;                         // Returns SSE Response
}

/** What the adapter must implement on the client */
interface IChatClientAdapter {
  /** Hook into the chat stream and provide React state */
  useChat(options: {
    endpoint: string;
    conversationId?: string;
    clientTools?: AgentClientTool[];    // Phase 2
    onToolResult?: (toolName: string, result: any) => void;
  }): ChatHookReturn;
}

// ai/adapters/tanstack-ai-adapter.ts  — concrete implementation
// ai/adapters/vercel-ai-adapter.ts    — future swap-in
// ai/adapters/copilotkit-adapter.ts   — future swap-in
```

This adapter boundary means Phase 1 server tools and Phase 2 client tools are defined in a provider-neutral format, then translated to TanStack AI's `toolDefinition().server()` / `.client()` by the adapter.

---

## Data Model

```
User 1──────* List 1──────* ListItem
User 1──────* Conversation 1──────* Message
```

### Drizzle Schema

```typescript
// db/schema.ts
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
// NOTE: Uses bun:sqlite driver via drizzle-orm/bun-sqlite

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),           // nanoid or uuid
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const lists = sqliteTable('lists', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),          // "Grocery Store", "Home Depot", etc.
  color: text('color'),                  // optional accent color
  icon: text('icon'),                    // optional emoji/icon identifier
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const listItems = sqliteTable('list_items', {
  id: text('id').primaryKey(),
  listId: text('list_id').notNull().references(() => lists.id, { onDelete: 'cascade' }),
  text: text('text').notNull(),          // "Milk", "2x4 lumber", etc.
  note: text('note'),                    // optional note/detail
  completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
  quantity: integer('quantity').default(1),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const conversations = sqliteTable('conversations', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title'),                  // auto-generated or user-set
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const messages = sqliteTable('messages', {
  id: text('id').primaryKey(),
  conversationId: text('conversation_id').notNull()
    .references(() => conversations.id, { onDelete: 'cascade' }),
  role: text('role').notNull(),          // 'user' | 'assistant' | 'system'
  content: text('content').notNull(),    // text content of the message
  toolCalls: text('tool_calls'),         // JSON-serialized tool call/result data (nullable)
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});
```

### Database Abstraction

The data access layer is abstracted behind a repository pattern so the backing store can be swapped:

```typescript
// db/repositories/list-repository.ts
export interface IListRepository {
  findAllByUser(userId: string): Promise<List[]>;
  findById(id: string): Promise<List | null>;
  create(data: CreateListInput): Promise<List>;
  update(id: string, data: UpdateListInput): Promise<List>;
  delete(id: string): Promise<void>;
  reorder(userId: string, orderedIds: string[]): Promise<void>;
}

// db/repositories/drizzle-list-repository.ts
export class DrizzleListRepository implements IListRepository {
  constructor(private db: DrizzleDB) {}
  // ... implementations using drizzle queries
}
```

Same pattern for `IListItemRepository` and `IConversationRepository`:

```typescript
// db/repositories/types.ts (additions)
export interface IConversationRepository {
  findAllByUser(userId: string): Promise<Conversation[]>;
  findById(id: string): Promise<Conversation | null>;
  create(data: { userId: string; title?: string }): Promise<Conversation>;
  updateTitle(id: string, title: string): Promise<void>;
  delete(id: string): Promise<void>;
}

export interface IMessageRepository {
  findByConversation(conversationId: string): Promise<Message[]>;
  create(data: CreateMessageInput): Promise<Message>;
  createMany(data: CreateMessageInput[]): Promise<Message[]>;
}
```

A factory or DI container resolves the concrete implementation based on config.

---

## Authentication

Minimal session-based auth using encrypted cookies. No external dependency.

### Flow

1. Register: `POST /api/auth/register` → hash password (argon2), create user, set session cookie
2. Login: `POST /api/auth/login` → verify password, set session cookie
3. Session: Encrypted cookie contains `{ userId, expiresAt }`, validated on each request via middleware
4. Logout: Clear cookie

### Implementation

- Password hashing: `argon2` (or `bcrypt` as fallback)
- Cookie encryption: `iron-session` or a simple `aes-256-gcm` wrapper
- Middleware: TanStack Start middleware that reads the cookie and attaches `userId` to the request context

No email verification, no OAuth, no password reset — this is a prototype.

---

## Application Features

### List Management

- **Create list** with name, optional color/icon
- **Rename/edit** list metadata
- **Delete list** (with confirmation)
- **Reorder lists** via drag-and-drop
- **View** as grid of cards or vertical stack (user preference)

### Item Management (within a list)

- **Add item** with text, optional quantity and note
- **Toggle complete** (click/tap the item)
- **Edit item** inline
- **Delete item** (swipe or icon)
- **Reorder items** via drag-and-drop within a list
- Completed items sink to bottom with visual distinction (strikethrough, muted)

### UI Layout

```
┌──────────────────────────────────────────────────────┐
│  Header: ListPilot logo  |  user menu  |  chat toggle │
├────────────────────────────────────┬─────────────────┤
│                                    │  Chat Sidebar   │
│   Main Content Area                │  (collapsible)  │
│                                    │                 │
│   ┌──────────┐  ┌──────────┐      │  Conv picker ▾  │
│   │ Groceries│  │ Hardware │      │  ─────────────  │
│   │ ☐ Milk   │  │ ☐ Nails  │      │  Messages...    │
│   │ ☐ Bread  │  │ ☐ 2x4s   │      │                 │
│   │ ☑ Eggs   │  │ ☐ Paint  │      │  ┌───────────┐ │
│   └──────────┘  └──────────┘      │  │ Input box │ │
│                                    │  └───────────┘ │
│   ┌──────────┐                     │                 │
│   │ + New    │                     │                 │
│   │   List   │                     │                 │
│   └──────────┘                     │                 │
│                                    │                 │
└────────────────────────────────────┴─────────────────┘
```

### Conversation Management

- **New conversation** button at top of chat sidebar
- **Conversation list** dropdown/picker showing recent conversations (title + timestamp)
- **Auto-title** — after the first assistant reply, generate a short title from the exchange
- **Switch conversations** — selecting a different conversation loads its message history
- **Delete conversation** with confirmation
- Messages persist across page reloads and sessions

- Main area: responsive grid/stack of list cards
- Sidebar: 350-400px wide, slides in from right, overlays on mobile
- Sidebar toggle: button in header or keyboard shortcut (Cmd+K or similar)

---

## Phase 1: AI Chat with Server Tools

### TanStack AI Integration

**Server-side setup** (API route):

```typescript
// app/routes/api/chat.ts
import { createChatAdapter } from '~/ai/adapters/tanstack-ai-adapter';
import { createServerTools } from '~/ai/tools';
import { buildSystemPrompt } from '~/ai/system-prompt';

export async function POST({ request }) {
  const { messages, conversationId } = await request.json();
  const userId = await getUserFromSession(request);

  // Ensure conversation exists (create if new)
  let convo = conversationId
    ? await conversationRepo.findById(conversationId)
    : await conversationRepo.create({ userId });

  // Persist incoming user message
  const userMsg = messages[messages.length - 1];
  await messageRepo.create({
    conversationId: convo.id,
    role: userMsg.role,
    content: userMsg.content,
  });

  const adapter = createChatAdapter();

  const response = adapter.createStream({
    messages,
    systemPrompt: buildSystemPrompt(userId),
    serverTools: createServerTools(userId),
    conversationId: convo.id,
  });

  // After stream completes, persist assistant response
  // (handled via stream callback / onFinish hook)

  return response;
}
```

**Loading conversation history** (server function):

```typescript
// app/server/conversations.ts
import { createServerFn } from '@tanstack/start';

export const getConversations = createServerFn('GET', async (_, ctx) => {
  const userId = await getUserFromSession(ctx.request);
  return conversationRepo.findAllByUser(userId);
});

export const getMessages = createServerFn('GET', async (conversationId: string, ctx) => {
  const userId = await getUserFromSession(ctx.request);
  // Verify ownership
  const convo = await conversationRepo.findById(conversationId);
  if (!convo || convo.userId !== userId) throw new Error('Not found');
  return messageRepo.findByConversation(conversationId);
});
```

**Client-side setup** (React):

```typescript
// Using @tanstack/ai-react useChat hook via our adapter
import { useChatAdapter } from '~/ai/adapters/tanstack-ai-adapter';

function ChatSidebar() {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const { data: conversations } = useQuery({ queryKey: ['conversations'], queryFn: getConversations });

  const { messages, input, setInput, sendMessage, isLoading } = useChatAdapter({
    endpoint: '/api/chat',
    conversationId,
    onToolResult: (toolName, result) => {
      // Invalidate list queries when data tools fire
      if (['create_list', 'add_item', 'remove_item', 'toggle_item'].includes(toolName)) {
        queryClient.invalidateQueries({ queryKey: ['lists'] });
      }
    },
  });

  return (
    <div className="flex flex-col h-full">
      <ConversationPicker
        conversations={conversations}
        activeId={conversationId}
        onSelect={setConversationId}
        onNew={() => setConversationId(null)}
      />
      <MessageList messages={messages} />
      <ChatInput value={input} onChange={setInput} onSend={sendMessage} loading={isLoading} />
    </div>
  );
}
```

### Server Tool Definitions

Tools are defined in an SDK-neutral format, then the adapter converts them to the SDK's native format (e.g., TanStack AI's `toolDefinition().server()`):

```typescript
// ai/tools/create-list.ts
import { z } from 'zod';
import type { AgentServerTool } from '~/ai/adapters/types';

export const createListTool = (userId: string): AgentServerTool => ({
  name: 'create_list',
  description: 'Create a new shopping or errand list',
  inputSchema: z.object({
    name: z.string().describe('Name of the list, e.g. "Grocery Store" or "Home Depot"'),
    color: z.string().optional().describe('Optional hex color for the list'),
  }),
  outputSchema: z.object({
    id: z.string(),
    name: z.string(),
  }),
  execute: async (input) => {
    const list = await listRepo.create({
      userId,
      name: input.name,
      color: input.color,
    });
    return { id: list.id, name: list.name };
  },
});

// ai/tools/add-item.ts
export const addItemTool = (userId: string): AgentServerTool => ({
  name: 'add_item',
  description: 'Add an item to a specific list',
  inputSchema: z.object({
    listId: z.string().describe('The ID of the list to add the item to'),
    text: z.string().describe('The item text, e.g. "Milk" or "2x4 lumber"'),
    quantity: z.number().optional().describe('Optional quantity, defaults to 1'),
    note: z.string().optional().describe('Optional note about the item'),
  }),
  outputSchema: z.object({
    id: z.string(),
    text: z.string(),
    listName: z.string(),
  }),
  execute: async (input) => {
    const list = await listRepo.findById(input.listId);
    if (!list || list.userId !== userId) throw new Error('List not found');
    
    const item = await itemRepo.create({
      listId: input.listId,
      text: input.text,
      quantity: input.quantity ?? 1,
      note: input.note,
    });
    return { id: item.id, text: item.text, listName: list.name };
  },
});

// ai/tools/index.ts — factory that returns all server tools for a user
export const createServerTools = (userId: string): AgentServerTool[] => [
  createListTool(userId),
  addItemTool(userId),
  removeItemTool(userId),
  getListsTool(userId),
  toggleItemTool(userId),
];
```

The TanStack AI adapter converts these to `toolDefinition().server()` calls. A Vercel AI SDK adapter would convert them to `tool()` objects. The tool definitions themselves never import from any SDK.

### Data Synchronization

When the agent creates/modifies data via tools, the client needs to reflect the changes. The adapter's `onToolResult` callback handles this:

1. **Tool results in the stream** — The SDK streams tool results back. The adapter's client hook exposes an `onToolResult` callback.
2. **Query invalidation** — When a mutation tool fires, the callback invalidates the relevant TanStack Query keys (see client-side setup above).
3. **Optimistic UI** — Not needed for Phase 1. The query invalidation triggers a refetch, which is fast enough for a prototype. Phase 2 highlight/scroll actions are instant (client-side only).

---

## Phase 2: Agent UI Manipulation Layer

This is the core prototype — building a CopilotKit-like system where components register their context and available actions with the agent.

### Concept: Component Context Registry

Components register themselves with a global registry, providing:
- **Readable context** — structured data the agent can see ("this list has 5 items, 2 completed")
- **Available actions** — predefined UI operations the agent can trigger ("highlight item X", "scroll to list Y", "expand list Z")

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    React Component Tree                  │
│                                                          │
│  ListCard ("Groceries")                                  │
│    useAgentReadable({                                    │
│      id: 'list-groceries-123',                           │
│      description: 'Grocery list with 5 items',           │
│      data: { name, items, completedCount }               │
│    })                                                    │
│    useAgentAction({                                      │
│      id: 'highlight-list-groceries-123',                 │
│      description: 'Highlight the Groceries list',        │
│      handler: () => setHighlighted(true)                 │
│    })                                                    │
│                                                          │
│  ListItem ("Milk")                                       │
│    useAgentReadable({ ... })                             │
│    useAgentAction({                                      │
│      id: 'highlight-item-milk-456',                      │
│      description: 'Highlight the Milk item',             │
│      handler: () => setHighlighted(true)                 │
│    })                                                    │
│    useAgentAction({                                      │
│      id: 'toggle-item-milk-456',                         │
│      description: 'Toggle completion of Milk item',      │
│      handler: () => toggleComplete()                     │
│    })                                                    │
│                                                          │
└──────────────┬──────────────────────────────────────────┘
               │ Context collected via React Context
┌──────────────▼──────────────────────────────────────────┐
│            Agent Context Provider                        │
│                                                          │
│  Maintains registry of:                                  │
│    - All readable contexts (serialized for system prompt)│
│    - All available actions (become client tool defs)     │
│                                                          │
│  On chat request:                                        │
│    1. Serialize readables → inject into system prompt    │
│    2. Convert actions → client-side toolDefinition()s   │
│    3. TanStack AI streams tool calls back               │
│    4. Client executes matching action handler            │
└─────────────────────────────────────────────────────────┘
```

### Hook Interfaces

```typescript
// hooks/useAgentReadable.ts
interface AgentReadableConfig {
  id: string;                          // unique identifier
  description: string;                 // human-readable for the LLM
  data: Record<string, unknown>;       // structured data
  dependencies?: unknown[];            // re-register when these change
}

function useAgentReadable(config: AgentReadableConfig): void {
  const registry = useAgentRegistry();
  
  useEffect(() => {
    registry.registerReadable(config.id, {
      description: config.description,
      data: config.data,
    });
    return () => registry.unregisterReadable(config.id);
  }, [config.id, ...config.dependencies ?? []]);
}
```

```typescript
// hooks/useAgentAction.ts
interface AgentActionConfig {
  id: string;
  name: string;                        // tool name for the LLM
  description: string;                 // what this action does
  parameters?: z.ZodObject<any>;       // optional parameters schema
  handler: (params?: any) => void | Promise<void>;
}

function useAgentAction(config: AgentActionConfig): void {
  const registry = useAgentRegistry();
  
  useEffect(() => {
    registry.registerAction(config.id, {
      name: config.name,
      description: config.description,
      parameters: config.parameters,
      handler: config.handler,
    });
    return () => registry.unregisterAction(config.id);
  }, [config.id]);
}
```

### Client Tool Execution

Phase 2 dynamically converts registered actions into `AgentClientTool` objects. The adapter then translates these to the SDK's native format (TanStack AI `.client()`, Vercel AI SDK client tools, CopilotKit actions, etc.):

```typescript
// ai/agent-registry.ts — builds client tools from registered actions
import type { AgentClientTool } from '~/ai/adapters/types';

function buildClientTools(registry: AgentRegistry): AgentClientTool[] {
  return registry.getActions().map(action => ({
    name: action.name,
    description: action.description,
    inputSchema: action.parameters ?? z.object({}),
    execute: async (input) => {
      await action.handler(input);
    },
  }));
}
```

The key insight: **server tools** (Phase 1) handle data operations. **Client tools** (Phase 2) handle UI manipulation. The LLM sees both and decides which to use.

### Predefined UI Actions (Phase 2 Scope)

| Action | Target | Effect |
|---|---|---|
| `highlight_list` | A list card | Pulse/glow animation on the card |
| `highlight_item` | A list item | Pulse/glow animation on the item row |
| `scroll_to_list` | A list card | Smooth scroll into viewport |
| `scroll_to_item` | A list item | Expand parent list + scroll to item |
| `expand_list` | A list card | Expand to show all items |
| `collapse_list` | A list card | Collapse to summary view |
| `toggle_item` | A list item | Toggle completion (visual only, also calls server) |
| `focus_list` | A list card | Dim other lists, spotlight this one |

These are not dynamic — each is a specific, designed interaction with a known visual behavior.

---

## Testing & Verification Strategy

Every milestone includes a verification loop. The implementing agent must not proceed to the next milestone until all tests for the current milestone pass. Tests serve as both correctness checks and a feedback mechanism — if a test fails, the agent should diagnose and fix before moving on.

### Testing Stack

- **Vitest** — Unit and integration tests. Runs in Bun-compatible mode. Covers repositories, tools, adapters, hooks, and components.
- **@testing-library/react** — Component tests. Renders components in jsdom, asserts on user-visible behavior (not implementation details).
- **Playwright CLI** — Primary E2E tool. Scripted browser automation tests run headlessly via `bunx playwright test`. Covers critical user flows and agent interaction flows.
- **Agent-browser skill** — Optional bonus. If available, use for visual verification and interactive debugging during implementation. Not required — all E2E verification must be achievable via Playwright CLI alone.
- **Drizzle test utilities** — Each test suite that touches the DB gets a fresh in-memory SQLite instance with migrations applied. No shared state between tests.

### Verification Loop Protocol

For each milestone, the implementing agent must:

1. **Write unit/component tests first** (or alongside) for the milestone's deliverables
2. **Run unit/component tests** (`bun run test`) — fix any failures before proceeding
3. **Write Playwright CLI E2E tests** for the milestone's user-facing flows
4. **Run the full test suite** (`bun run test:all`) before declaring the milestone complete
5. **If any test fails**, fix the issue and re-run. Do not skip or disable tests.
6. **If agent-browser is available**, use it for visual verification and interactive debugging — but never depend on it. All verifications must be captured in Playwright CLI tests.
7. **Log test output** — capture and report pass/fail counts for each milestone

### Milestone 1 Tests: Database & Repositories

```
tests/
  db/
    list-repository.test.ts        # CRUD operations, reorder, user scoping
    item-repository.test.ts        # CRUD, completion toggle, reorder, cascade delete
    conversation-repository.test.ts # CRUD, user scoping
    message-repository.test.ts     # Create, findByConversation, ordering
```

**What to verify:**
- Each repository method works against a fresh in-memory SQLite
- User scoping: user A cannot access user B's lists
- Cascade deletes: deleting a list removes its items
- Reorder operations update sortOrder correctly
- Timestamps are set on create/update

```typescript
// Example: tests/db/list-repository.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '../helpers/test-db';

describe('ListRepository', () => {
  let db: TestDb;
  let repo: DrizzleListRepository;

  beforeEach(async () => {
    db = await createTestDb();            // in-memory SQLite + migrations
    repo = new DrizzleListRepository(db);
  });

  it('creates a list and retrieves it by user', async () => {
    const list = await repo.create({ userId: 'user-1', name: 'Groceries' });
    const lists = await repo.findAllByUser('user-1');
    expect(lists).toHaveLength(1);
    expect(lists[0].name).toBe('Groceries');
  });

  it('does not return other users lists', async () => {
    await repo.create({ userId: 'user-1', name: 'Groceries' });
    const lists = await repo.findAllByUser('user-2');
    expect(lists).toHaveLength(0);
  });
  
  // ... cascade delete, reorder, update, etc.
});
```

**Test helper — in-memory DB factory:**

```typescript
// tests/helpers/test-db.ts
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { Database } from 'bun:sqlite';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import * as schema from '../../db/schema';

export async function createTestDb() {
  const sqlite = new Database(':memory:');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: './db/migrations' });
  return db;
}
```

### Milestone 2 Tests: Authentication

```
tests/
  auth/
    password.test.ts               # Hash + verify round-trip
    session.test.ts                # Encrypt/decrypt cookie, expiry
    auth-flow.test.ts              # Register → login → session → logout (integration)
```

**What to verify:**
- Password hashing produces different hashes for same input (salting)
- Password verification succeeds/fails correctly
- Session cookie encrypts and decrypts without data loss
- Expired sessions are rejected
- Registration with duplicate username fails gracefully
- Login with wrong password returns appropriate error

### Milestone 3 Tests: List UI Components + E2E

```
tests/
  components/
    ListCard.test.tsx              # Renders items, toggle complete, add item input
    ListGrid.test.tsx              # Renders multiple cards, empty state
    ListItem.test.tsx              # Renders text, quantity, completed state, click toggle
    CreateListDialog.test.tsx      # Form validation, submit callback
  e2e/
    lists.spec.ts                  # Playwright: full CRUD flow
```

**Component tests verify:**
- ListCard renders correct item count and list name
- Clicking an item toggles its visual completion state
- Add item input calls the mutation callback with correct data
- Empty list shows appropriate empty state
- Delete confirmation dialog appears and works

**E2E tests verify (Playwright):**
- User can log in
- User can create a new list with a name
- User can add items to a list
- User can toggle item completion
- User can delete an item
- User can delete a list (with confirmation)
- Drag-and-drop reorder works (if implemented)
- Page reload preserves all data

```typescript
// Example: tests/e2e/lists.spec.ts
import { test, expect } from '@playwright/test';

test.describe('List Management', () => {
  test.beforeEach(async ({ page }) => {
    // Seed test user, login
    await page.goto('/login');
    await page.fill('[name=username]', 'testuser');
    await page.fill('[name=password]', 'testpass');
    await page.click('button[type=submit]');
    await expect(page).toHaveURL('/dashboard');
  });

  test('creates a list and adds items', async ({ page }) => {
    // Create list
    await page.click('[data-testid=create-list-button]');
    await page.fill('[data-testid=list-name-input]', 'Grocery Store');
    await page.click('[data-testid=create-list-submit]');
    await expect(page.locator('[data-testid=list-card]')).toHaveCount(1);
    
    // Add item
    await page.fill('[data-testid=add-item-input]', 'Milk');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-testid=list-item]')).toHaveCount(1);
    await expect(page.locator('[data-testid=list-item]')).toContainText('Milk');
  });

  test('toggles item completion', async ({ page }) => {
    // ... setup list with items
    await page.click('[data-testid=list-item]:first-child');
    await expect(page.locator('[data-testid=list-item]:first-child')).toHaveAttribute(
      'data-completed', 'true'
    );
  });
});
```

### Milestone 4 Tests: AI Chat + Conversation Persistence

```
tests/
  ai/
    tools/
      create-list.test.ts         # Tool executes, creates list, returns expected shape
      add-item.test.ts            # Tool executes, adds item, verifies list ownership
      remove-item.test.ts         # Tool executes, removes item, ownership check
      get-lists.test.ts           # Tool returns correct data for user
    adapters/
      tanstack-ai-adapter.test.ts # Adapter translates AgentServerTool → TanStack AI tool
    system-prompt.test.ts          # Prompt builder includes list context
  conversations/
    conversation-flow.test.ts      # Create, load messages, switch, delete
  e2e/
    chat.spec.ts                   # Playwright: send message, see response, tool results update UI
```

**Tool tests verify (unit, no LLM call):**
- Each tool's execute function performs the correct DB operation
- Ownership checks prevent cross-user access
- Tool output matches declared outputSchema
- Error cases (missing list, invalid input) throw meaningful errors

```typescript
// Example: tests/ai/tools/create-list.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { createListTool } from '../../../app/ai/tools/create-list';
import { createTestDb } from '../../helpers/test-db';

describe('create_list tool', () => {
  let tool: AgentServerTool;

  beforeEach(async () => {
    const db = await createTestDb();
    // Seed a test user
    await seedUser(db, { id: 'user-1', username: 'test' });
    tool = createListTool('user-1');
  });

  it('creates a list and returns id + name', async () => {
    const result = await tool.execute({ name: 'Groceries' });
    expect(result).toHaveProperty('id');
    expect(result.name).toBe('Groceries');
  });

  it('rejects when user does not exist', async () => {
    const badTool = createListTool('nonexistent');
    await expect(badTool.execute({ name: 'Test' })).rejects.toThrow();
  });
});
```

**Adapter tests verify:**
- `IChatAdapter.createStream()` is called with correctly translated tools
- `AgentServerTool` objects are translated to TanStack AI `toolDefinition().server()` format
- `AgentClientTool` objects are translated to TanStack AI `toolDefinition().client()` format
- The adapter handles the message format translation (AdapterMessage ↔ SDK format)

**Conversation tests verify:**
- Creating a new conversation returns a valid ID
- Sending a message persists it to the database
- Loading a conversation returns messages in order
- Switching conversations loads the correct history
- Deleting a conversation removes all its messages (cascade)

**E2E chat tests verify (Playwright):**
- Chat sidebar opens and closes
- User can type a message and see a streaming response
- Agent tool calls (e.g., "create a grocery list") result in visible UI updates
- Conversation persists across page reload
- User can start a new conversation
- User can switch between conversations

```typescript
// Example: tests/e2e/chat.spec.ts
import { test, expect } from '@playwright/test';

test.describe('AI Chat', () => {
  test('agent creates a list via chat', async ({ page }) => {
    await loginAsTestUser(page);

    // Open chat
    await page.click('[data-testid=chat-toggle]');
    await expect(page.locator('[data-testid=chat-panel]')).toBeVisible();

    // Send message
    await page.fill('[data-testid=chat-input]', 'Create a grocery list');
    await page.keyboard.press('Enter');

    // Wait for response with tool result
    await expect(page.locator('[data-testid=chat-message-assistant]')).toBeVisible({
      timeout: 15000, // LLM response can be slow
    });

    // Verify list appeared in the UI
    await expect(page.locator('[data-testid=list-card]')).toContainText(/grocery/i);
  });

  test('conversation persists across reload', async ({ page }) => {
    await loginAsTestUser(page);
    await page.click('[data-testid=chat-toggle]');
    
    // Send a message
    await page.fill('[data-testid=chat-input]', 'Hello');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-testid=chat-message-assistant]')).toBeVisible({
      timeout: 15000,
    });
    
    // Reload
    await page.reload();
    await page.click('[data-testid=chat-toggle]');
    
    // Messages should still be there
    await expect(page.locator('[data-testid=chat-message-user]')).toContainText('Hello');
  });
});
```

### Milestone 5 Tests: Agent UI Layer (Phase 2)

```
tests/
  agent/
    registry.test.ts               # Register/unregister readables and actions
    build-client-tools.test.ts     # Registry → AgentClientTool[] conversion
  components/
    ListCard.agent.test.tsx        # Verifies readable registration content
    ListItem.agent.test.tsx        # Verifies action registration
  e2e/
    agent-ui.spec.ts               # Playwright: agent highlights, scrolls, expands via chat
```

**Registry tests verify:**
- `registerReadable` adds to registry, `unregisterReadable` removes
- `registerAction` adds to registry, `unregisterAction` removes
- `getReadables()` returns current snapshot
- `getActions()` returns current snapshot
- `buildClientTools()` produces valid `AgentClientTool[]` from registered actions
- Re-registering with same ID updates (doesn't duplicate)

**Component agent tests verify:**
- When ListCard mounts, it registers a readable with correct data shape
- When ListCard unmounts, it unregisters
- When ListItem mounts, it registers highlight/toggle actions
- Action handlers execute the correct DOM mutations (highlight class applied, etc.)

**E2E agent UI tests verify (Playwright):**
- User asks "which list has the most items?" → agent highlights the correct list card
- User asks "show me the milk item" → agent scrolls to and highlights the item
- User asks "expand the grocery list" → list card expands to show all items
- Highlight animation appears and auto-clears after timeout
- Multiple agent actions in sequence work correctly

```typescript
// Example: tests/e2e/agent-ui.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Agent UI Manipulation', () => {
  test('agent highlights a list when asked about it', async ({ page }) => {
    await loginAsTestUser(page);
    // Ensure test data: two lists with items
    await seedTestLists(page);

    await page.click('[data-testid=chat-toggle]');
    await page.fill('[data-testid=chat-input]', 'Which list has the most items? Highlight it.');
    await page.keyboard.press('Enter');

    // Wait for agent response + UI action
    await expect(page.locator('[data-testid=list-card][data-highlighted=true]')).toBeVisible({
      timeout: 15000,
    });
  });

  test('agent scrolls to a specific item', async ({ page }) => {
    await loginAsTestUser(page);
    await seedTestLists(page); // seed enough items to require scrolling

    await page.click('[data-testid=chat-toggle]');
    await page.fill('[data-testid=chat-input]', 'Find the milk item and show it to me');
    await page.keyboard.press('Enter');

    // The item should be scrolled into view and highlighted
    const milkItem = page.locator('[data-testid=list-item]:has-text("Milk")');
    await expect(milkItem).toBeInViewport({ timeout: 15000 });
    await expect(milkItem).toHaveAttribute('data-highlighted', 'true');
  });
});
```

### Test Infrastructure Requirements

**Test DB factory** — Every test file that touches the database must use `createTestDb()` which returns a fresh in-memory SQLite instance with all migrations applied. No shared database state between test files.

**Test user seeding** — A `seedTestUser()` helper that creates a user and returns their session cookie for authenticated requests. Used by both integration and E2E tests.

**Agent-browser verification (optional)** — If the agent-browser skill is available, the implementing agent can use it for visual debugging and exploratory testing. This is a convenience, not a requirement. All verifications must exist as Playwright CLI tests regardless.

**E2E test setup (Playwright CLI)** — Playwright config starts the dev server (`bun run dev`), waits for it to be ready, seeds a test database, and tears down after. The E2E database should be a separate SQLite file that gets wiped between test runs. Runs via `bunx playwright test` CLI.

**data-testid attributes** — All interactive elements must have `data-testid` attributes for both agent-browser identification and Playwright selectors. This is a hard requirement, not optional. Components should include them from initial implementation, not bolted on later.

**CI-friendly** — All Playwright CLI tests must run headlessly. No tests should depend on screen resolution or OS-specific behavior.

---

## Project Structure

```
listpilot/
├── app/
│   ├── routes/
│   │   ├── __root.tsx                  # Root layout with providers
│   │   ├── index.tsx                   # Landing/login redirect
│   │   ├── login.tsx                   # Login page
│   │   ├── register.tsx                # Register page
│   │   ├── dashboard.tsx               # Main app (authenticated)
│   │   └── api/
│   │       ├── chat.ts                 # AI chat endpoint
│   │       └── auth/
│   │           ├── login.ts
│   │           ├── register.ts
│   │           └── logout.ts
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Header.tsx
│   │   │   ├── Sidebar.tsx             # Chat sidebar container
│   │   │   └── AppShell.tsx
│   │   ├── lists/
│   │   │   ├── ListCard.tsx            # Individual list card
│   │   │   ├── ListGrid.tsx            # Grid of list cards
│   │   │   ├── ListItem.tsx            # Individual item row
│   │   │   ├── ListItemInput.tsx       # Add item input
│   │   │   ├── CreateListDialog.tsx
│   │   │   └── EditListDialog.tsx
│   │   ├── chat/
│   │   │   ├── ChatPanel.tsx           # Chat sidebar panel
│   │   │   ├── ChatMessage.tsx         # Individual message bubble
│   │   │   ├── ChatInput.tsx           # Message input
│   │   │   ├── ConversationPicker.tsx  # Conversation list/switcher
│   │   │   └── ToolResultCard.tsx      # Visual display of tool results
│   │   └── ui/                         # Shared UI primitives / Mantine overrides
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useLists.ts                 # TanStack Query hooks for list CRUD
│   │   ├── useConversations.ts         # TanStack Query hooks for conversation CRUD
│   │   ├── useAgentReadable.ts         # Phase 2 (SDK-agnostic)
│   │   ├── useAgentAction.ts           # Phase 2 (SDK-agnostic)
│   │   └── useAgentRegistry.ts         # Phase 2 (SDK-agnostic)
│   ├── ai/
│   │   ├── adapters/
│   │   │   ├── types.ts               # IChatAdapter, IChatClientAdapter, AgentServerTool, AgentClientTool
│   │   │   └── tanstack-ai-adapter.ts # Concrete TanStack AI implementation
│   │   ├── tools/
│   │   │   ├── index.ts               # createServerTools() factory
│   │   │   ├── create-list.ts         # AgentServerTool
│   │   │   ├── add-item.ts            # AgentServerTool
│   │   │   ├── remove-item.ts         # AgentServerTool
│   │   │   ├── get-lists.ts           # AgentServerTool
│   │   │   └── toggle-item.ts         # AgentServerTool
│   │   ├── agent-registry.ts          # Phase 2: registry + buildClientTools()
│   │   └── system-prompt.ts           # System prompt construction
│   └── lib/
│       ├── auth.ts                     # Session management utilities
│       └── utils.ts                    # General utilities
├── db/
│   ├── index.ts                        # DB connection + Drizzle instance
│   ├── schema.ts                       # Drizzle schema definitions
│   ├── migrate.ts                      # Migration runner
│   ├── seed.ts                         # Development seed data
│   ├── migrations/                     # Generated migration files
│   └── repositories/
│       ├── types.ts                    # Repository interfaces (IListRepository, etc.)
│       ├── list-repository.ts          # Drizzle implementation
│       ├── item-repository.ts          # Drizzle implementation
│       ├── conversation-repository.ts  # Drizzle implementation
│       └── message-repository.ts       # Drizzle implementation
├── tests/
│   ├── helpers/
│   │   ├── test-db.ts                 # createTestDb() — in-memory SQLite factory
│   │   ├── seed.ts                    # seedTestUser(), seedTestLists() helpers
│   │   └── auth.ts                    # getTestSessionCookie() helper
│   ├── db/
│   │   ├── list-repository.test.ts
│   │   ├── item-repository.test.ts
│   │   ├── conversation-repository.test.ts
│   │   └── message-repository.test.ts
│   ├── auth/
│   │   ├── password.test.ts
│   │   ├── session.test.ts
│   │   └── auth-flow.test.ts
│   ├── ai/
│   │   ├── tools/
│   │   │   ├── create-list.test.ts
│   │   │   ├── add-item.test.ts
│   │   │   ├── remove-item.test.ts
│   │   │   └── get-lists.test.ts
│   │   ├── adapters/
│   │   │   └── tanstack-ai-adapter.test.ts
│   │   └── system-prompt.test.ts
│   ├── agent/                         # Phase 2
│   │   ├── registry.test.ts
│   │   └── build-client-tools.test.ts
│   ├── components/
│   │   ├── ListCard.test.tsx
│   │   ├── ListGrid.test.tsx
│   │   ├── ListItem.test.tsx
│   │   ├── CreateListDialog.test.tsx
│   │   ├── ListCard.agent.test.tsx     # Phase 2
│   │   └── ListItem.agent.test.tsx     # Phase 2
│   ├── conversations/
│   │   └── conversation-flow.test.ts
│   └── e2e/
│       ├── lists.spec.ts
│       ├── chat.spec.ts
│       └── agent-ui.spec.ts           # Phase 2
├── vitest.config.ts
├── playwright.config.ts
├── drizzle.config.ts
├── vite.config.ts                      # TanStack Start + Nitro bun preset
├── tsconfig.json
├── package.json
└── .env                                # API keys, DB path, session secret
```

---

## Implementation Plan (for Agent Execution)

### Milestone 1: Project Scaffold & Database
1. Init TanStack Start project (`bunx create-tanstack-start@latest`), configure for Bun runtime
2. Configure Tailwind CSS v4 + Mantine v7 (install `@mantine/core`, `@mantine/hooks`, `@mantine/notifications`, wrap root in `MantineProvider`)
3. Set up Drizzle ORM with `bun:sqlite`, define schema (users, lists, listItems, conversations, messages), run initial migration
4. Implement repository pattern with Drizzle implementations for all entities
5. Seed script with sample data for development
6. Write `createTestDb()` helper for in-memory test databases
7. Write repository tests for all CRUD operations, user scoping, and cascade behavior
8. **GATE: `bun run test` — all repository tests pass**

### Milestone 2: Authentication
1. Implement argon2 password hashing utility
2. Create session cookie management (encrypt/decrypt)
3. Build login and register API routes
4. Build login and register pages with form validation
5. Add auth middleware to protect dashboard route
6. Write tests for password hashing, session management, and auth flow
7. **GATE: `bun run test` — all auth tests pass, plus all M1 tests still pass**

### Milestone 3: List CRUD UI
1. Build `AppShell` layout with header (include `data-testid` attributes from the start)
2. Build `ListGrid` component with responsive grid layout
3. Build `ListCard` with item list, add item input, toggle complete
4. Implement drag-and-drop for item reorder within lists
5. Implement drag-and-drop for list reorder
6. Build `CreateListDialog` and `EditListDialog`
7. Wire all mutations to server functions via TanStack Query
8. Write component tests for ListCard, ListGrid, ListItem, CreateListDialog
9. Write Playwright CLI E2E tests for full list CRUD flow (create list, add/toggle/delete items, empty states)
10. **GATE: `bun run test:all` — all unit, component, and E2E tests pass**

### Milestone 4: AI Chat with Conversation Persistence (Phase 1 Complete)
1. Define `IChatAdapter` / `IChatClientAdapter` interfaces in `ai/adapters/types.ts`
2. Implement `tanstack-ai-adapter.ts` (installs `@tanstack/ai`, `@tanstack/ai-react`, `@tanstack/ai-anthropic`)
3. Define SDK-neutral server tools: `create_list`, `add_item`, `remove_item`, `get_lists`, `toggle_item`
4. Create chat API route using adapter, with message persistence (save user + assistant messages)
5. Build `ConversationPicker` — list conversations, create new, switch active
6. Build `ChatPanel` sidebar with collapsible behavior
7. Build `ChatMessage` component with tool result rendering
8. Wire `onToolResult` callback for query invalidation
9. System prompt that includes current list summary as context
10. Auto-generate conversation title from first exchange
11. Write unit tests for each tool's execute function (against test DB, no LLM)
12. Write adapter translation tests
13. Write conversation persistence tests
14. Write Playwright CLI E2E tests for chat flow (sidebar open/close, message send/receive, tool results update UI, conversation persistence across reload)
15. **GATE: `bun run test:all` — all tests pass including new AI/chat tests**

### Milestone 5: Agent UI Layer (Phase 2)
1. Implement `AgentRegistryProvider` context (SDK-agnostic)
2. Implement `useAgentReadable` hook (SDK-agnostic)
3. Implement `useAgentAction` hook (SDK-agnostic)
4. Add readable registrations to `ListCard` and `ListItem` components
5. Add action registrations (highlight, scroll, expand, etc.)
6. Implement visual effects: highlight glow, focus/dim, scroll-into-view
7. Implement `buildClientTools()` in agent-registry (SDK-neutral → `AgentClientTool[]`)
8. Update adapter to accept and translate client tools
9. Wire client tools into chat request alongside server tools
10. Update system prompt to explain available UI actions to the LLM
11. Write registry unit tests (register, unregister, snapshot, buildClientTools)
12. Write component agent tests (readable/action registration on mount/unmount)
13. Write Playwright CLI E2E tests for agent UI actions (highlight, scroll-to, expand via chat commands)
14. **GATE: `bun run test:all` — full suite green. All milestones verified.**

### Post-MVP Tasks
1. **Context serializer with budget** — Serialize registered readables into the system prompt with a token budget. Truncate or summarize large context (many lists/items) to stay within limits. Filter by relevance if possible.
2. **Alternative adapter implementations** — Build `vercel-ai-adapter.ts` and/or `copilotkit-adapter.ts` to validate the abstraction works across SDKs.
3. **Database swap** — Implement Postgres repository and test with Supabase.
4. **WebSocket real-time sync** — For multi-tab / multi-device updates.
5. **Mobile responsive** — Sidebar overlay, touch-friendly drag-and-drop.

---

## Key Design Decisions & Rationale

**SDK-agnostic agent layer with adapter pattern** — The hooks (`useAgentReadable`, `useAgentAction`) and registry never import from TanStack AI, Vercel AI SDK, or any other provider. They produce neutral `AgentServerTool` / `AgentClientTool` objects. A thin adapter in `ai/adapters/` translates these to the concrete SDK. This means the Phase 2 prototype validates the *pattern* regardless of which SDK backs it, and the same component registrations work if the project later moves to CopilotKit, Vercel AI SDK, or a homerolled solution.

**TanStack AI as the initial adapter** — Aligns with the learning goal. The isomorphic tool system (`toolDefinition().server()` / `.client()`) maps cleanly to the adapter interface. Being alpha means rougher edges but the API surface is well-designed.

**Repository pattern for DB** — Drizzle is great but tightly coupling queries throughout the app makes it painful to swap to Postgres/Supabase later. The repository interface adds minimal overhead and makes the swap a single implementation change.

**Cookie sessions over JWT** — For a multi-user prototype with SSR, server-side session validation via cookies is simpler and more secure than JWTs. No token refresh logic, no client-side storage concerns.

**Predefined actions, not dynamic HTML** — The phase 2 UI manipulation is explicitly not "the agent writes arbitrary HTML/CSS." Every action is a designed, tested interaction registered by the component itself. This is safer, more predictable, and closer to how production copilot features actually work.

**Client tools for UI, server tools for data** — Clean separation. The LLM doesn't need to know where a tool executes. The adapter handles routing. The agent sees "highlight_item" and "add_item" as equally available tools — one runs in the browser, the other on the server.

**Conversation persistence** — Messages are stored server-side so chat history survives page reloads and sessions. Conversations are scoped to users. The `messages` table stores the full message including serialized tool call/result data, so conversation replay is lossless.

---

## Open Questions / TBD

1. **TanStack AI hook API stability** — The `useChat` hook from `@tanstack/ai-react` may change before beta. The adapter abstraction mitigates this — changes are localized to one file.
2. **Client tool approval flow** — TanStack AI has built-in tool approval. Should UI actions require user approval before executing? Probably no for highlights/scrolls, maybe yes for toggling completion.
3. **Real-time sync** — If multiple tabs are open, tool-triggered mutations won't propagate. Fine for prototype; post-MVP task.
4. **Drag-and-drop library** — `@dnd-kit/core` vs `@atlassian/pragmatic-drag-and-drop`. Decide at implementation time based on bundle size and TanStack Start compatibility.
5. **Message format normalization** — Different SDKs have different message formats (UIMessage vs CoreMessage vs custom). The adapter needs to handle this translation. Define a canonical `AdapterMessage` type early.
6. **Bun HMR** — There are reported HMR issues with Bun + TanStack Start (router issue #6034). If HMR is unreliable during dev, fall back to `bun --bun vite dev` without the Nitro bun preset for development (only use the preset for production builds). This does not affect tests or production.
7. **E2E test determinism** — Agent-browser verification during development naturally involves the real LLM and is non-deterministic — that's fine, the agent can interpret results. For Playwright CLI tests (milestone gates, CI), consider using a stub adapter that returns canned tool calls to make tests fast and deterministic. This stub adapter fits naturally into the adapter abstraction — just swap `tanstack-ai-adapter` for `stub-adapter` in the test environment.
