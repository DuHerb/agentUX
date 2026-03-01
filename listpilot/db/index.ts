import { Database } from 'bun:sqlite';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import * as schema from './schema';

const DB_PATH = process.env.DATABASE_URL ?? './data/listpilot.db';

const sqlite = new Database(DB_PATH);
sqlite.exec('PRAGMA journal_mode = WAL;');
sqlite.exec('PRAGMA foreign_keys = ON;');

export const db = drizzle(sqlite, { schema });

export type DB = typeof db;

/** Create an in-memory database for testing */
export function createTestDb() {
  const testSqlite = new Database(':memory:');
  testSqlite.exec('PRAGMA foreign_keys = ON;');
  return drizzle(testSqlite, { schema });
}
