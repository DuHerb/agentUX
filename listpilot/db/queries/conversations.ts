import { eq, desc } from 'drizzle-orm';
import { conversations } from '../schema';
import type { BunSQLiteDatabase } from 'drizzle-orm/bun-sqlite';

type DB = BunSQLiteDatabase;

export async function createConversation(
  db: DB,
  data: { userId: string; title?: string },
) {
  const id = crypto.randomUUID();
  const now = new Date();
  const [conversation] = await db
    .insert(conversations)
    .values({
      id,
      userId: data.userId,
      title: data.title ?? null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return conversation;
}

export async function getConversationsByUserId(db: DB, userId: string) {
  return db
    .select()
    .from(conversations)
    .where(eq(conversations.userId, userId))
    .orderBy(desc(conversations.updatedAt));
}

export async function getConversationById(db: DB, id: string) {
  const [conversation] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, id));
  return conversation ?? null;
}

export async function updateConversationTitle(
  db: DB,
  id: string,
  title: string,
) {
  const [conversation] = await db
    .update(conversations)
    .set({ title, updatedAt: new Date() })
    .where(eq(conversations.id, id))
    .returning();
  return conversation ?? null;
}

export async function deleteConversation(db: DB, id: string) {
  await db.delete(conversations).where(eq(conversations.id, id));
}
