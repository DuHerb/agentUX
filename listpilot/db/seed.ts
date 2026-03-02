import { Database } from 'bun:sqlite';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import { hash } from '@node-rs/argon2';
import { mkdirSync } from 'node:fs';
import { createUser } from './queries/users';
import { createList } from './queries/lists';
import { createItem } from './queries/items';
import { createConversation } from './queries/conversations';
import { createMessage } from './queries/messages';

const DB_PATH = process.env.DATABASE_URL ?? './data/listpilot.db';

// Ensure data directory exists
mkdirSync('./data', { recursive: true });

const sqlite = new Database(DB_PATH);
sqlite.exec('PRAGMA journal_mode = WAL;');
sqlite.exec('PRAGMA foreign_keys = ON;');

const db = drizzle(sqlite);

// Run migrations first
migrate(db, { migrationsFolder: './db/migrations' });

console.log('Seeding database...');

// Clear existing data (order matters for foreign keys)
sqlite.exec('DELETE FROM messages;');
sqlite.exec('DELETE FROM conversations;');
sqlite.exec('DELETE FROM list_items;');
sqlite.exec('DELETE FROM lists;');
sqlite.exec('DELETE FROM users;');

// Create test user
const passwordHash = await hash('password123');
const user = await createUser(db, {
  username: 'demo',
  passwordHash,
});
console.log(`Created user: ${user.username} (id: ${user.id})`);

// Create sample lists with items
const groceries = await createList(db, {
  userId: user.id,
  name: 'Grocery Store',
  color: '#4CAF50',
  icon: '🛒',
});
await createItem(db, { listId: groceries.id, text: 'Milk', quantity: 1 });
await createItem(db, { listId: groceries.id, text: 'Bread', quantity: 2 });
const eggs = await createItem(db, { listId: groceries.id, text: 'Eggs', quantity: 12 });
// Toggle eggs as completed
const { toggleItem } = await import('./queries/items');
await toggleItem(db, eggs.id);
await createItem(db, { listId: groceries.id, text: 'Butter' });
await createItem(db, { listId: groceries.id, text: 'Cheese', note: 'Sharp cheddar' });
console.log(`Created list: ${groceries.name} with 5 items`);

const hardware = await createList(db, {
  userId: user.id,
  name: 'Home Depot',
  color: '#FF9800',
  icon: '🔨',
});
await createItem(db, { listId: hardware.id, text: 'Nails', note: '2 inch finishing nails' });
await createItem(db, { listId: hardware.id, text: '2x4 lumber', quantity: 4 });
await createItem(db, { listId: hardware.id, text: 'Paint', note: 'Eggshell white, 1 gallon' });
console.log(`Created list: ${hardware.name} with 3 items`);

const clothing = await createList(db, {
  userId: user.id,
  name: 'Clothing',
  color: '#2196F3',
  icon: '👕',
});
await createItem(db, { listId: clothing.id, text: 'Winter jacket' });
await createItem(db, { listId: clothing.id, text: 'Running shoes', note: 'Size 10' });
console.log(`Created list: ${clothing.name} with 2 items`);

// Create sample conversation
const convo = await createConversation(db, {
  userId: user.id,
  title: 'Getting started',
});
await createMessage(db, {
  conversationId: convo.id,
  role: 'user',
  content: 'Can you add milk to my grocery list?',
});
await createMessage(db, {
  conversationId: convo.id,
  role: 'assistant',
  content: 'I\'ve added milk to your Grocery Store list.',
  toolName: 'add_item',
  toolArgs: JSON.stringify({ listId: groceries.id, text: 'Milk' }),
  toolResult: JSON.stringify({ success: true }),
});
console.log(`Created conversation: ${convo.title}`);

console.log('\nSeed complete!');
console.log('Login credentials: demo / password123');

sqlite.close();
