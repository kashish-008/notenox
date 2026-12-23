import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { DATABASE_MIGRATIONS } from "../src/database/migrations.js";
import {
  assertNoteChangesAllowed,
  enqueueDraftSave,
  flushScheduledDraft,
  setNotesCompletionInDatabase,
  validateNoteIds,
} from "../src/features/notes/noteOperations.js";

function createDatabase() {
  const native = new DatabaseSync(":memory:");
  native.exec("PRAGMA foreign_keys = ON;");
  for (const migration of DATABASE_MIGRATIONS) native.exec(migration.sql);

  const database = {
    getFirstAsync: async (sql, ...params) => native.prepare(sql).get(...params),
    runAsync: async (sql, ...params) => native.prepare(sql).run(...params),
    getAllAsync: async (sql, ...params) => native.prepare(sql).all(...params),
  };

  const insert = native.prepare(
    `INSERT INTO notes (
      id, account_id, title, body, note_type, created_at, updated_at,
      is_completed, revision
    ) VALUES (?, ?, ?, '', 'text', ?, ?, ?, 1)`,
  );

  return {
    native,
    database,
    addNote(id, isCompleted = 0, accountId = null, deletedAt = null) {
      insert.run(
        id,
        accountId,
        id,
        "2026-12-23T10:00:00.000Z",
        "2026-12-23T10:00:00.000Z",
        isCompleted,
      );
      if (deletedAt) {
        native
          .prepare("UPDATE notes SET deleted_at = ? WHERE id = ?")
          .run(deletedAt, id);
      }
    },
    getNote(id) {
      return native.prepare("SELECT * FROM notes WHERE id = ?").get(id);
    },
    close() {
      native.close();
    },
  };
}

async function runInTransaction(native, operation) {
  native.exec("BEGIN");
  try {
    const result = await operation();
    native.exec("COMMIT");
    return result;
  } catch (error) {
    native.exec("ROLLBACK");
    throw error;
  }
}

test("bulk completion updates only notes that need a state change", async () => {
  const fixture = createDatabase();
  fixture.addNote("completed", 1);
  fixture.addNote("incomplete-a", 0);
  fixture.addNote("incomplete-b", 0);
  const snapshots = [];

  await runInTransaction(fixture.native, () =>
    setNotesCompletionInDatabase(
      fixture.database,
      ["completed", "incomplete-a", "incomplete-b"],
      true,
      null,
      async (_database, noteId) => snapshots.push(noteId),
      "2026-12-23T11:00:00.000Z",
    ),
  );

  assert.equal(fixture.getNote("completed").revision, 1);
  assert.equal(fixture.getNote("incomplete-a").is_completed, 1);
  assert.equal(fixture.getNote("incomplete-b").is_completed, 1);
  assert.equal(fixture.getNote("incomplete-a").revision, 2);
  assert.deepEqual(snapshots, ["incomplete-a", "incomplete-b"]);
  fixture.close();
});

test("bulk completion validates every selected note before writing", async () => {
  const fixture = createDatabase();
  fixture.addNote("available", 0);
  fixture.addNote("deleted", 0, null, "2026-12-23T11:00:00.000Z");
  const snapshots = [];

  await assert.rejects(
    runInTransaction(fixture.native, () =>
      setNotesCompletionInDatabase(
        fixture.database,
        ["available", "deleted"],
        true,
        null,
        async (_database, noteId) => snapshots.push(noteId),
      ),
    ),
    /unavailable/,
  );

  assert.equal(fixture.getNote("available").is_completed, 0);
  assert.deepEqual(snapshots, []);
  fixture.close();
});

test("bulk completion rolls back all updates if snapshot enqueue fails", async () => {
  const fixture = createDatabase();
  fixture.addNote("note-a", 0);
  fixture.addNote("note-b", 0);

  await assert.rejects(
    runInTransaction(fixture.native, () =>
      setNotesCompletionInDatabase(
        fixture.database,
        ["note-a", "note-b"],
        true,
        null,
        async (_database, noteId) => {
          if (noteId === "note-b") throw new Error("Snapshot queue failed");
        },
      ),
    ),
    /Snapshot queue failed/,
  );

  assert.equal(fixture.getNote("note-a").is_completed, 0);
  assert.equal(fixture.getNote("note-b").is_completed, 0);
  assert.equal(fixture.getNote("note-a").revision, 1);
  fixture.close();
});

test("bulk completion rejects empty, duplicate, and malformed IDs", () => {
  assert.throws(() => validateNoteIds([]), /At least one note ID/);
  assert.throws(() => validateNoteIds(["note-a", "note-a"]), /unique/);
  assert.throws(() => validateNoteIds(["note-a", " "]), /non-empty/);
});

test("completed notes allow color changes but reject content changes", () => {
  const completedNote = { is_completed: 1 };

  assert.doesNotThrow(() =>
    assertNoteChangesAllowed(completedNote, { color: "mint" }),
  );
  assert.doesNotThrow(() =>
    assertNoteChangesAllowed(completedNote, { isCompleted: false }),
  );
  assert.throws(
    () => assertNoteChangesAllowed(completedNote, { title: "Changed" }),
    /unchecked before editing/,
  );
  assert.throws(
    () => assertNoteChangesAllowed(completedNote, { body: "Changed" }),
    /unchecked before editing/,
  );
  assert.throws(
    () => assertNoteChangesAllowed(completedNote, { isCompleted: true }),
    /unchecked before editing/,
  );
});

test("draft save queue serializes writes and persists a reverted draft after an in-flight write", async () => {
  const queueRef = { current: Promise.resolve() };
  const lastQueuedDraftRef = { current: { title: "Original", body: "" } };
  const writes = [];
  let releaseFirst;
  const firstWrite = new Promise((resolve) => {
    releaseFirst = resolve;
  });

  const first = enqueueDraftSave(
    queueRef,
    lastQueuedDraftRef,
    { title: "Intermediate", body: "" },
    async (draft) => {
      writes.push(draft.title);
      await firstWrite;
    },
  );
  const second = enqueueDraftSave(
    queueRef,
    lastQueuedDraftRef,
    { title: "Original", body: "" },
    async (draft) => writes.push(draft.title),
  );

  assert.equal(first.queued, true);
  assert.equal(second.queued, true);
  releaseFirst();
  await Promise.all([first.promise, second.promise]);

  assert.deepEqual(writes, ["Intermediate", "Original"]);
  assert.deepEqual(lastQueuedDraftRef.current, { title: "Original", body: "" });
});

test("draft save queue recovers after a failed write and retries the latest draft", async () => {
  const queueRef = { current: Promise.resolve() };
  const lastQueuedDraftRef = { current: { title: "Saved", body: "" } };
  const draft = { title: "Retry me", body: "" };

  const failed = enqueueDraftSave(
    queueRef,
    lastQueuedDraftRef,
    draft,
    async () => {
      throw new Error("Disk unavailable");
    },
  );
  await assert.rejects(failed.promise, /Disk unavailable/);
  await Promise.resolve();

  const retry = enqueueDraftSave(
    queueRef,
    lastQueuedDraftRef,
    draft,
    async (value) => value,
  );
  assert.equal(retry.queued, true);
  assert.deepEqual(await retry.promise, draft);
});

test("flush clears the pending timer and persists the latest draft", async () => {
  const timerRef = { current: 42 };
  const latestDraftRef = { current: { title: "Latest", body: "Draft" } };
  const cleared = [];
  const saved = [];

  await flushScheduledDraft({
    timerRef,
    latestDraftRef,
    clearTimer: (timer) => cleared.push(timer),
    persistDraft: async (draft) => saved.push(draft),
  });

  assert.deepEqual(cleared, [42]);
  assert.equal(timerRef.current, null);
  assert.deepEqual(saved, [{ title: "Latest", body: "Draft" }]);
});

test("bulk completion rejects invalid state, callback, account, and unavailable IDs", async () => {
  const fixture = createDatabase();
  fixture.addNote("account-note", 0, "account-a");

  await assert.rejects(
    setNotesCompletionInDatabase(
      fixture.database,
      ["account-note"],
      "true",
      "account-a",
      async () => {},
    ),
    /must be a boolean/,
  );
  await assert.rejects(
    setNotesCompletionInDatabase(
      fixture.database,
      ["account-note"],
      true,
      "account-a",
      null,
    ),
    /snapshot callback is required/,
  );
  await assert.rejects(
    setNotesCompletionInDatabase(
      fixture.database,
      ["account-note"],
      true,
      "account-b",
      async () => {},
    ),
    /unavailable/,
  );
  fixture.close();
});

test("draft save queue skips an identical queued draft and validates dependencies", async () => {
  const queueRef = { current: Promise.resolve() };
  const lastQueuedDraftRef = { current: { title: "Same", body: "Body" } };
  let saveCount = 0;

  const skipped = enqueueDraftSave(
    queueRef,
    lastQueuedDraftRef,
    { title: "Same", body: "Body" },
    async () => {
      saveCount += 1;
    },
  );
  assert.equal(skipped.queued, false);
  await skipped.promise;
  assert.equal(saveCount, 0);

  assert.throws(
    () =>
      enqueueDraftSave(
        null,
        lastQueuedDraftRef,
        { title: "A", body: "B" },
        async () => {},
      ),
    /dependencies are invalid/,
  );
  assert.throws(
    () =>
      enqueueDraftSave(
        queueRef,
        lastQueuedDraftRef,
        { title: "A" },
        async () => {},
      ),
    /string title and body/,
  );
  assert.throws(
    () =>
      enqueueDraftSave(
        queueRef,
        lastQueuedDraftRef,
        { title: "A", body: "B" },
        null,
      ),
    /dependencies are invalid/,
  );
});

test("flush persists the latest draft without a timer and validates dependencies", async () => {
  const latestDraftRef = {
    current: { title: "No timer", body: "Still saved" },
  };
  let persisted;
  await flushScheduledDraft({
    timerRef: { current: null },
    latestDraftRef,
    persistDraft: async (draft) => {
      persisted = draft;
    },
  });
  assert.deepEqual(persisted, latestDraftRef.current);

  assert.throws(
    () =>
      flushScheduledDraft({
        timerRef: null,
        latestDraftRef,
        persistDraft: async () => {},
      }),
    /dependencies are invalid/,
  );
});
