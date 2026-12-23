import * as SQLite from "expo-sqlite";
import { DATABASE_MIGRATIONS } from "./migrations.js";

const DATABASE_NAME = "notenox.db";
let databasePromise;
let operationQueue = Promise.resolve();

function serialize(operation) {
  const result = operationQueue.then(operation, operation);
  operationQueue = result.catch(() => undefined);
  return result;
}

async function applyMigrations(database) {
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  for (const migration of DATABASE_MIGRATIONS) {
    const applied = await database.getFirstAsync(
      "SELECT version FROM schema_migrations WHERE version = ?",
      migration.version,
    );
    if (applied) continue;

    await database.withTransactionAsync(async () => {
      const alreadyApplied = await database.getFirstAsync(
        "SELECT version FROM schema_migrations WHERE version = ?",
        migration.version,
      );
      if (alreadyApplied) return;

      await database.execAsync(migration.sql);
      await database.runAsync(
        "INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)",
        migration.version,
        migration.name,
        new Date().toISOString(),
      );
    });
  }
}

async function openDatabase() {
  const database = await SQLite.openDatabaseAsync(DATABASE_NAME);
  try {
    await applyMigrations(database);
    return database;
  } catch (error) {
    await database.closeAsync();
    throw error;
  }
}

export function initializeDatabase() {
  if (!databasePromise) {
    databasePromise = openDatabase().catch((error) => {
      databasePromise = undefined;
      throw error;
    });
  }
  return databasePromise;
}

export async function withDatabase(callback) {
  const database = await initializeDatabase();
  return serialize(() => callback(database));
}

export async function withDatabaseTransaction(callback) {
  const database = await initializeDatabase();
  return serialize(() =>
    database.withTransactionAsync(() => callback(database)),
  );
}
