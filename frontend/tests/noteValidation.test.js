import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import {
  getNoteSortClause,
  normalizeOptionalTitle,
  validateChecklistItemContent,
  validateChecklistOrder,
  validateTextBody,
} from "../src/features/notes/noteValidation.js";

test("optional title normalizes blanks and rejects non-strings", () => {
  assert.equal(normalizeOptionalTitle(undefined), null);
  assert.equal(normalizeOptionalTitle("  "), null);
  assert.equal(normalizeOptionalTitle("  Shopping "), "Shopping");
  assert.throws(() => normalizeOptionalTitle(42), TypeError);
});

test("text body accepts an empty draft and preserves line breaks", () => {
  assert.equal(validateTextBody(""), "");
  assert.equal(validateTextBody("First\nSecond"), "First\nSecond");
  assert.throws(() => validateTextBody(null), TypeError);
});

test("checklist item content cannot be blank", () => {
  assert.equal(validateChecklistItemContent(" Buy milk "), " Buy milk ");
  assert.throws(() => validateChecklistItemContent("\n "), /cannot be empty/);
});

test("reordering must contain every active item once", () => {
  assert.deepEqual(validateChecklistOrder(["a", "b", "c"], ["c", "a", "b"]), [
    "c",
    "a",
    "b",
  ]);
  assert.throws(() => validateChecklistOrder(["a", "b"], ["a", "a"]));
  assert.throws(() => validateChecklistOrder(["a", "b"], ["a"]));
  assert.throws(() => validateChecklistOrder(["a", "b"], ["a", "c"]));
});

test("sort SQL comes only from a fixed whitelist", () => {
  assert.match(getNoteSortClause("recent"), /updated_at DESC/);
  assert.match(getNoteSortClause("created"), /created_at DESC/);
  assert.match(getNoteSortClause("oldestModified"), /updated_at ASC/);
  assert.match(getNoteSortClause("oldestCreated"), /created_at ASC/);
  assert.match(getNoteSortClause("alphabetical"), /COLLATE NOCASE ASC/);
  assert.throws(() => getNoteSortClause("updated_at; DROP TABLE notes"));
});

test("sort clauses keep equal timestamps in a deterministic order", () => {
  for (const sort of [
    "recent",
    "created",
    "oldestModified",
    "oldestCreated",
    "alphabetical",
  ]) {
    assert.match(getNoteSortClause(sort), /id ASC$/);
  }
});

test("alphabetical sorting is case-insensitive and places untitled notes last", () => {
  const database = new DatabaseSync(":memory:");
  database.exec(`CREATE TABLE notes (
    id TEXT PRIMARY KEY,
    title TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`);
  const insert = database.prepare(
    "INSERT INTO notes (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)",
  );
  insert.run("z-beta", "beta", "2026-01-01", "2026-02-01");
  insert.run("a-alpha", "Alpha", "2026-01-01", "2026-02-01");
  insert.run("b-alpha", "alpha", "2026-01-01", "2026-02-01");
  insert.run("untitled-null", null, "2026-01-01", "2026-02-01");
  insert.run("untitled-blank", "   ", "2026-01-01", "2026-02-01");

  const ids = database
    .prepare(
      `SELECT id FROM notes ORDER BY ${getNoteSortClause("alphabetical")}`,
    )
    .all()
    .map((row) => row.id);

  assert.deepEqual(ids, [
    "a-alpha",
    "b-alpha",
    "z-beta",
    "untitled-blank",
    "untitled-null",
  ]);
  database.close();
});

test("recent sorting uses the note id as a stable final tie-breaker", () => {
  const database = new DatabaseSync(":memory:");
  database.exec(`CREATE TABLE notes (
    id TEXT PRIMARY KEY,
    title TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`);
  const insert = database.prepare(
    "INSERT INTO notes (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)",
  );
  insert.run("note-b", "B", "2026-01-01", "2026-02-01");
  insert.run("note-a", "A", "2026-01-01", "2026-02-01");

  const ids = database
    .prepare(`SELECT id FROM notes ORDER BY ${getNoteSortClause("recent")}`)
    .all()
    .map((row) => row.id);

  assert.deepEqual(ids, ["note-a", "note-b"]);
  database.close();
});
