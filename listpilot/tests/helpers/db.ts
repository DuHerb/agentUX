import { Database } from 'bun:sqlite'
import { drizzle } from 'drizzle-orm/bun-sqlite'
import { migrate } from 'drizzle-orm/bun-sqlite/migrator'
import * as schema from '../../db/schema'
import type { BunSQLiteDatabase } from 'drizzle-orm/bun-sqlite'

export type TestDB = BunSQLiteDatabase<typeof schema>

/** Create an in-memory SQLite database with all migrations applied */
export function createTestDb(): TestDB {
  const sqlite = new Database(':memory:')
  sqlite.exec('PRAGMA foreign_keys = ON;')
  const db = drizzle(sqlite, { schema })
  migrate(db, { migrationsFolder: './db/migrations' })
  return db
}

/** Create a test user with known credentials */
export async function seedTestUser(
  db: TestDB,
  overrides: Partial<{
    id: string
    username: string
    passwordHash: string
  }> = {},
) {
  const now = new Date()
  const [user] = await db
    .insert(schema.users)
    .values({
      id: overrides.id ?? 'test-user-1',
      username: overrides.username ?? 'testuser',
      passwordHash: overrides.passwordHash ?? 'hashed-password-placeholder',
      createdAt: now,
    })
    .returning()
  return user
}

/** Create sample lists and items for a user */
export async function seedTestLists(
  db: TestDB,
  userId: string = 'test-user-1',
) {
  const now = new Date()

  const [groceries] = await db
    .insert(schema.lists)
    .values({
      id: 'list-groceries',
      userId,
      name: 'Groceries',
      color: '#4CAF50',
      icon: 'cart',
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    })
    .returning()

  const [errands] = await db
    .insert(schema.lists)
    .values({
      id: 'list-errands',
      userId,
      name: 'Errands',
      color: '#2196F3',
      icon: 'clipboard',
      sortOrder: 1,
      createdAt: now,
      updatedAt: now,
    })
    .returning()

  const items = await db
    .insert(schema.listItems)
    .values([
      {
        id: 'item-milk',
        listId: groceries.id,
        text: 'Milk',
        quantity: 2,
        sortOrder: 0,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'item-bread',
        listId: groceries.id,
        text: 'Bread',
        quantity: 1,
        sortOrder: 1,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'item-drycleaning',
        listId: errands.id,
        text: 'Pick up dry cleaning',
        completed: true,
        sortOrder: 0,
        createdAt: now,
        updatedAt: now,
      },
    ])
    .returning()

  return { lists: [groceries, errands], items }
}
