import { eq, asc, and } from 'drizzle-orm';
import { listItems } from '../schema';
import type { BunSQLiteDatabase } from 'drizzle-orm/bun-sqlite';

type DB = BunSQLiteDatabase;

export async function createItem(
  db: DB,
  data: {
    listId: string;
    text: string;
    note?: string;
    quantity?: number;
  },
) {
  const id = crypto.randomUUID();
  const now = new Date();

  // Get max sort order for list's items
  const existing = await db
    .select({ sortOrder: listItems.sortOrder })
    .from(listItems)
    .where(eq(listItems.listId, data.listId))
    .orderBy(asc(listItems.sortOrder));
  const nextOrder = existing.length > 0
    ? existing[existing.length - 1].sortOrder + 1
    : 0;

  const [item] = await db
    .insert(listItems)
    .values({
      id,
      listId: data.listId,
      text: data.text,
      note: data.note ?? null,
      completed: false,
      quantity: data.quantity ?? 1,
      sortOrder: nextOrder,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return item;
}

export async function getItemsByListId(db: DB, listId: string) {
  return db
    .select()
    .from(listItems)
    .where(eq(listItems.listId, listId))
    .orderBy(asc(listItems.sortOrder));
}

export async function updateItem(
  db: DB,
  id: string,
  data: { text?: string; note?: string; quantity?: number },
) {
  const [item] = await db
    .update(listItems)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(listItems.id, id))
    .returning();
  return item ?? null;
}

export async function deleteItem(db: DB, id: string) {
  await db.delete(listItems).where(eq(listItems.id, id));
}

export async function toggleItem(db: DB, id: string) {
  // Get current state
  const [current] = await db
    .select({ completed: listItems.completed })
    .from(listItems)
    .where(eq(listItems.id, id));
  if (!current) return null;

  const [item] = await db
    .update(listItems)
    .set({ completed: !current.completed, updatedAt: new Date() })
    .where(eq(listItems.id, id))
    .returning();
  return item ?? null;
}

export async function reorderItems(
  db: DB,
  listId: string,
  orderedIds: string[],
) {
  for (let i = 0; i < orderedIds.length; i++) {
    await db
      .update(listItems)
      .set({ sortOrder: i, updatedAt: new Date() })
      .where(eq(listItems.id, orderedIds[i]));
  }
}
