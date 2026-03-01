import { eq } from 'drizzle-orm';
import { users } from '../schema';
import type { BunSQLiteDatabase } from 'drizzle-orm/bun-sqlite';

type DB = BunSQLiteDatabase;

export async function createUser(
  db: DB,
  data: { username: string; passwordHash: string },
) {
  const id = crypto.randomUUID();
  const now = new Date();
  const [user] = await db
    .insert(users)
    .values({
      id,
      username: data.username,
      passwordHash: data.passwordHash,
      createdAt: now,
    })
    .returning();
  return user;
}

export async function getUserByUsername(db: DB, username: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.username, username));
  return user ?? null;
}

export async function getUserById(db: DB, id: string) {
  const [user] = await db.select().from(users).where(eq(users.id, id));
  return user ?? null;
}
