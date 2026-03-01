import { Database } from 'bun:sqlite';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import { mkdirSync } from 'node:fs';

const DB_PATH = process.env.DATABASE_URL ?? './data/listpilot.db';

// Ensure data directory exists
mkdirSync('./data', { recursive: true });

const sqlite = new Database(DB_PATH);
sqlite.exec('PRAGMA journal_mode = WAL;');
sqlite.exec('PRAGMA foreign_keys = ON;');

const db = drizzle(sqlite);

console.log('Running migrations...');
migrate(db, { migrationsFolder: './db/migrations' });
console.log('Migrations complete.');

sqlite.close();
