import { eq, asc } from 'drizzle-orm';
import { messages } from '../schema';
import type { BunSQLiteDatabase } from 'drizzle-orm/bun-sqlite';

type DB = BunSQLiteDatabase;

export async function createMessage(
  db: DB,
  data: {
    conversationId: string;
    role: string;
    content: string;
    toolName?: string;
    toolArgs?: string;
    toolResult?: string;
  },
) {
  const id = crypto.randomUUID();
  const now = new Date();
  const [message] = await db
    .insert(messages)
    .values({
      id,
      conversationId: data.conversationId,
      role: data.role,
      content: data.content,
      toolName: data.toolName ?? null,
      toolArgs: data.toolArgs ?? null,
      toolResult: data.toolResult ?? null,
      createdAt: now,
    })
    .returning();
  return message;
}

export async function getMessagesByConversationId(
  db: DB,
  conversationId: string,
) {
  return db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.createdAt));
}
