import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { DATABASE_MIGRATIONS } from "../src/database/migrations.js";

function createDatabase() {
  const database = new DatabaseSync(":memory:");
  database.exec("PRAGMA foreign_keys = ON;");
  database.exec(`CREATE TABLE schema_migrations (
    version INTEGER PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    applied_at TEXT NOT NULL
  );`);
  for (const migration of DATABASE_MIGRATIONS) {
    database.exec(migration.sql);
    database
      .prepare(
        "INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)",
      )
      .run(migration.version, migration.name, new Date().toISOString());
  }
  return database;
}

test("migration creates all local data tables", () => {
  const database = createDatabase();
  const names = database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all()
    .map((row) => row.name);
  for (const name of [
    "notes",
    "checklist_items",
    "sync_queue",
    "sync_metadata",
    "app_settings",
    "schema_migrations",
  ]) {
    assert.ok(names.includes(name), `Missing table: ${name}`);
  }
  assert.equal(
    database
      .prepare("SELECT MAX(version) AS version FROM schema_migrations")
      .get().version,
    3,
  );
  database.close();
});

test("checklist items cascade when a parent note is permanently removed", () => {
  const database = createDatabase();
  database
    .prepare(
      "INSERT INTO notes (id, note_type, created_at, updated_at) VALUES (?, 'checklist', ?, ?)",
    )
    .run("note-1", "now", "now");
  database
    .prepare(
      "INSERT INTO checklist_items (id, note_id, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
    )
    .run("item-1", "note-1", "Test item", "now", "now");
  database.prepare("DELETE FROM notes WHERE id = ?").run("note-1");
  assert.equal(
    database.prepare("SELECT COUNT(*) AS count FROM checklist_items").get()
      .count,
    0,
  );
  database.close();
});

test("purge outbox row survives permanent note deletion", () => {
  const database = createDatabase();
  database
    .prepare(
      "INSERT INTO notes (id, note_type, created_at, updated_at) VALUES (?, 'text', ?, ?)",
    )
    .run("note-2", "now", "now");
  database
    .prepare(
      `INSERT INTO sync_queue (
    id, operation_id, entity_type, entity_id, operation_type, payload, created_at
  ) VALUES (?, ?, 'note', ?, 'purge', ?, ?)`,
    )
    .run("queue-1", "op-1", "note-2", "{}", "now");
  database.prepare("DELETE FROM notes WHERE id = ?").run("note-2");
  assert.equal(
    database.prepare("SELECT COUNT(*) AS count FROM notes").get().count,
    0,
  );
  assert.equal(
    database.prepare("SELECT COUNT(*) AS count FROM sync_queue").get().count,
    1,
  );
  database.close();
});

test("database constraints reject invalid note types and null bodies", () => {
  const database = createDatabase();
  assert.throws(() =>
    database
      .prepare(
        "INSERT INTO notes (id, body, note_type, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
      )
      .run("bad-1", null, "text", "now", "now"),
  );
  assert.throws(() =>
    database
      .prepare(
        "INSERT INTO notes (id, note_type, created_at, updated_at) VALUES (?, ?, ?, ?)",
      )
      .run("bad-2", "image", "now", "now"),
  );
  database.close();
});

test("completion migration defaults existing and new notes to incomplete", () => {
  const database = new DatabaseSync(":memory:");
  database.exec("PRAGMA foreign_keys = ON;");
  database.exec(`CREATE TABLE schema_migrations (
    version INTEGER PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    applied_at TEXT NOT NULL
  );`);
  database.exec(DATABASE_MIGRATIONS[0].sql);
  database
    .prepare(
      "INSERT INTO notes (id, note_type, created_at, updated_at) VALUES (?, 'text', ?, ?)",
    )
    .run("existing-note", "now", "now");
  database.exec(DATABASE_MIGRATIONS[1].sql);
  const existing = database
    .prepare("SELECT is_completed FROM notes WHERE id = ?")
    .get("existing-note");
  assert.equal(existing.is_completed, 0);
  database
    .prepare(
      "INSERT INTO notes (id, note_type, created_at, updated_at) VALUES (?, 'text', ?, ?)",
    )
    .run("new-note", "now", "now");
  database
    .prepare("UPDATE notes SET is_completed = 1 WHERE id = ?")
    .run("new-note");
  assert.equal(
    database
      .prepare("SELECT is_completed FROM notes WHERE id = ?")
      .get("new-note").is_completed,
    1,
  );
  assert.throws(() =>
    database
      .prepare("UPDATE notes SET is_completed = 2 WHERE id = ?")
      .run("new-note"),
  );
  database.close();
});

test("archive migration preserves existing notes and adds an empty archive state", () => {
  const database = new DatabaseSync(":memory:");
  database.exec("PRAGMA foreign_keys = ON;");
  database.exec(`CREATE TABLE schema_migrations (
    version INTEGER PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    applied_at TEXT NOT NULL
  );`);
  database.exec(DATABASE_MIGRATIONS[0].sql);
  database
    .prepare(
      "INSERT INTO notes (id, note_type, created_at, updated_at) VALUES (?, 'text', ?, ?)",
    )
    .run("existing-note", "now", "now");
  database.exec(DATABASE_MIGRATIONS[1].sql);
  database.exec(DATABASE_MIGRATIONS[2].sql);
  const existing = database
    .prepare("SELECT archived_at FROM notes WHERE id = ?")
    .get("existing-note");
  assert.equal(existing.archived_at, null);
  database
    .prepare("UPDATE notes SET archived_at = ? WHERE id = ?")
    .run("2026-12-23", "existing-note");
  assert.equal(
    database
      .prepare(
        "SELECT COUNT(*) AS count FROM notes WHERE archived_at IS NOT NULL",
      )
      .get().count,
    1,
  );
  database.close();
});
