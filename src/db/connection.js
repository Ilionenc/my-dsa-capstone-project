import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDir, '../..');
const schemaPath = path.join(currentDir, 'schema.sql');
const databasePath = path.join(projectRoot, 'data', 'events.sqlite');

export function openDatabase() {
  mkdirSync(path.dirname(databasePath), { recursive: true });

  const database = new DatabaseSync(databasePath);
  database.exec('PRAGMA foreign_keys = ON');
  database.exec(readFileSync(schemaPath, 'utf8'));

  const userColumns = new Set(
  database.prepare('PRAGMA table_info(users)').all().map((column) => column.name),
);

if (!userColumns.has('password_hash')) {
  database.exec('ALTER TABLE users ADD COLUMN password_hash TEXT');
}

if (!userColumns.has('role')) {
  database.exec(
    "ALTER TABLE users ADD COLUMN role TEXT CHECK (role IS NULL OR role IN ('attendee', 'organizer', 'staff'))",
  );
}

  return database;
}