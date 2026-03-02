import { eq, asc } from 'drizzle-orm';
import { lists } from '../schema';
import type { BunSQLiteDatabase } from 'drizzle-orm/bun-sqlite';

type DB = BunSQLiteDatabase;

export async function createList(
  db: DB,
  data: { userId: string; name: string; color?: string; icon?: string },
) {
  const id = crypto.randomUUID();
  const now = new Date();

  // Get max sort order for user's lists
  const existing = await db
    .select({ sortOrder: lists.sortOrder })
    .from(lists)
    .where(eq(lists.userId, data.userId))
    .orderBy(asc(lists.sortOrder));
  const nextOrder = existing.length > 0
    ? existing[existing.length - 1].sortOrder + 1
    : 0;

  const [list] = await db
    .insert(lists)
    .values({
      id,
      userId: data.userId,
      name: data.name,
      color: data.color ?? null,
      icon: data.icon ?? null,
      sortOrder: nextOrder,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return list;
}

export async function getListsByUserId(db: DB, userId: string) {
  return db
    .select()
    .from(lists)
    .where(eq(lists.userId, userId))
    .orderBy(asc(lists.sortOrder));
}

export async function getListById(db: DB, id: string) {
  const [list] = await db.select().from(lists).where(eq(lists.id, id));
  return list ?? null;
}

export async function updateList(
  db: DB,
  id: string,
  data: { name?: string; color?: string; icon?: string },
) {
  const [list] = await db
    .update(lists)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(lists.id, id))
    .returning();
  return list ?? null;
}

export async function deleteList(db: DB, id: string) {
  await db.delete(lists).where(eq(lists.id, id));
}

export async function reorderLists(
  db: DB,
  _userId: string,
  orderedIds: string[],
) {
  for (let i = 0; i < orderedIds.length; i++) {
    await db
      .update(lists)
      .set({ sortOrder: i, updatedAt: new Date() })
      .where(eq(lists.id, orderedIds[i]));
  }
}
