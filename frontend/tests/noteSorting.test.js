import assert from "node:assert/strict";
import test from "node:test";
import { sortTrashNotes } from "../src/features/notes/noteSorting.js";

const note = (id, title, createdAt, deletedAt) => ({
  id,
  title,
  createdAt,
  deletedAt,
});

test("Trash sorting keeps equal deletion timestamps in a stable ID order", () => {
  const notes = [
    note("note-b", "B", "2026-12-20", "2026-12-22"),
    note("note-a", "A", "2026-12-20", "2026-12-22"),
  ];

  assert.deepEqual(
    sortTrashNotes(notes, "deleted").map((item) => item.id),
    ["note-a", "note-b"],
  );
});

test("Trash created-time sorting keeps equal timestamps in a stable ID order", () => {
  const notes = [
    note("note-b", "B", "2026-12-20", "2026-12-22"),
    note("note-a", "A", "2026-12-20", "2026-12-22"),
  ];

  assert.deepEqual(
    sortTrashNotes(notes, "created").map((item) => item.id),
    ["note-a", "note-b"],
  );
});

test("Trash alphabetical sorting is case-insensitive and keeps untitled notes last", () => {
  const notes = [
    note("untitled", null, "2026-12-20", "2026-12-22"),
    note("beta", "Beta", "2026-12-20", "2026-12-22"),
    note("alpha-b", "alpha", "2026-12-20", "2026-12-22"),
    note("alpha-a", "Alpha", "2026-12-20", "2026-12-22"),
  ];

  assert.deepEqual(
    sortTrashNotes(notes, "alphabetical").map((item) => item.id),
    ["alpha-a", "alpha-b", "beta", "untitled"],
  );
});

test("Trash sorting does not mutate the source list", () => {
  const notes = [
    note("note-b", "B", "2026-12-20", "2026-12-22"),
    note("note-a", "A", "2026-12-21", "2026-12-23"),
  ];
  const originalIds = notes.map((item) => item.id);

  sortTrashNotes(notes, "deleted");

  assert.deepEqual(
    notes.map((item) => item.id),
    originalIds,
  );
});

test("Trash sorting uses the ID tie-breaker when a date is invalid", () => {
  const notes = [
    note("note-b", "B", "invalid", "invalid"),
    note("note-a", "A", "invalid", "invalid"),
  ];

  assert.deepEqual(
    sortTrashNotes(notes, "deleted").map((item) => item.id),
    ["note-a", "note-b"],
  );
});
