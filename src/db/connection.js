import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDir, '../..');
const schemaPath = path.join(currentDir, 'schema.sql');
const databasePath = path.join(projectRoot, 'data', 'events.sqlite');

function ensureColumn(database, table, column, definition) {
  const columns = new Set(
    database.prepare(`PRAGMA table_info(${table})`).all().map((row) => row.name),
  );
  if (!columns.has(column)) {
    database.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export function openDatabase() {
  mkdirSync(path.dirname(databasePath), { recursive: true });

  const database = new DatabaseSync(databasePath);
  database.exec('PRAGMA foreign_keys = ON');
  database.exec(readFileSync(schemaPath, 'utf8'));

  ensureColumn(database, 'users', 'password_hash', 'TEXT');
  ensureColumn(database, 'users', 'role', "TEXT CHECK (role IS NULL OR role IN ('attendee', 'organizer', 'staff'))");
  ensureColumn(database, 'bookings', 'refund_cents', 'INTEGER NOT NULL DEFAULT 0 CHECK (refund_cents >= 0)');
  ensureColumn(database, 'bookings', 'expires_at', 'TEXT');
  ensureColumn(database, 'bookings', 'cancel_reason', "TEXT CHECK (cancel_reason IS NULL OR cancel_reason IN ('attendee', 'expired'))");
  ensureColumn(database, 'bookings', 'checked_in_at', 'TEXT');
  database.exec("UPDATE bookings SET expires_at = datetime(created_at, '+10 minutes') WHERE status = 'pending' AND expires_at IS NULL");

  return database;
}
