import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { DATABASE_MIGRATIONS } from "../src/database/migrations.js";
import {
  addChecklistItemToDatabase,
  deleteChecklistItemFromDatabase,
  reorderChecklistItemsInDatabase,
  updateChecklistItemInDatabase,
} from "../src/features/notes/checklistDatabaseOperations.js";

function createDatabase() {
  const native = new DatabaseSync(":memory:");
  native.exec("PRAGMA foreign_keys = ON;");
  for (const migration of DATABASE_MIGRATIONS) native.exec(migration.sql);

  const database = {
    getFirstAsync: async (sql, ...params) => native.prepare(sql).get(...params),
    runAsync: async (sql, ...params) => native.prepare(sql).run(...params),
    getAllAsync: async (sql, ...params) => native.prepare(sql).all(...params),
  };
  let snapshotId = 0;

  return {
    native,
    database,
    addNote(
      id,
      {
        type = "checklist",
        completed = 0,
        deletedAt = null,
        accountId = null,
      } = {},
    ) {
      native
        .prepare(
          `INSERT INTO notes (
          id, account_id, title, body, note_type, created_at, updated_at,
          is_completed, revision, deleted_at
        ) VALUES (?, ?, ?, '', ?, ?, ?, ?, 1, ?)`,
        )
        .run(
          id,
          accountId,
          id,
          type,
          "2026-12-23T10:00:00.000Z",
          "2026-12-23T10:00:00.000Z",
          completed,
          deletedAt,
        );
    },
    async enqueueSnapshot(db, noteId, accountId) {
      snapshotId += 1;
      const note = await db.getFirstAsync(
        "SELECT * FROM notes WHERE id = ? AND account_id IS ?",
        noteId,
        accountId,
      );
      await db.runAsync(
        `INSERT INTO sync_queue (
          id, operation_id, account_id, entity_type, entity_id,
          operation_type, payload, base_revision, created_at
        ) VALUES (?, ?, ?, 'note', ?, 'upsert', ?, ?, ?)`,
        `queue-${snapshotId}`,
        `operation-${snapshotId}`,
        accountId,
        noteId,
        JSON.stringify({ noteId, revision: note.revision }),
        note.revision - 1,
        "2026-12-23T10:01:00.000Z",
      );
    },
    item(id) {
      return native
        .prepare("SELECT * FROM checklist_items WHERE id = ?")
        .get(id);
    },
    note(id) {
      return native.prepare("SELECT * FROM notes WHERE id = ?").get(id);
    },
    queueCount() {
      return native.prepare("SELECT COUNT(*) AS count FROM sync_queue").get()
        .count;
    },
    close() {
      native.close();
    },
  };
}

async function transaction(native, operation) {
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

const timestamp = "2026-12-23T11:00:00.000Z";

test("checklist repository operations add, update, delete, and reorder items", async () => {
  const fixture = createDatabase();
  fixture.addNote("checklist");

  const first = await transaction(fixture.native, () =>
    addChecklistItemToDatabase(
      fixture.database,
      {
        noteId: "checklist",
        content: " First item ",
        accountId: null,
        itemId: "item-1",
        timestamp,
      },
      fixture.enqueueSnapshot,
    ),
  );
  const second = await transaction(fixture.native, () =>
    addChecklistItemToDatabase(
      fixture.database,
      {
        noteId: "checklist",
        content: "Second item",
        accountId: null,
        itemId: "item-2",
        timestamp,
      },
      fixture.enqueueSnapshot,
    ),
  );

  assert.equal(first.content, " First item ");
  assert.equal(second.position, 1);
  assert.equal(fixture.note("checklist").revision, 3);

  const updated = await transaction(fixture.native, () =>
    updateChecklistItemInDatabase(
      fixture.database,
      "item-1",
      { content: "Renamed", isCompleted: true },
      null,
      fixture.enqueueSnapshot,
      timestamp,
    ),
  );
  assert.equal(updated.content, "Renamed");
  assert.equal(updated.isCompleted, true);

  await transaction(fixture.native, () =>
    reorderChecklistItemsInDatabase(
      fixture.database,
      "checklist",
      ["item-2", "item-1"],
      null,
      fixture.enqueueSnapshot,
      timestamp,
    ),
  );
  assert.equal(fixture.item("item-2").position, 0);
  assert.equal(fixture.item("item-1").position, 1);

  await transaction(fixture.native, () =>
    deleteChecklistItemFromDatabase(
      fixture.database,
      "item-2",
      null,
      fixture.enqueueSnapshot,
      timestamp,
    ),
  );
  assert.ok(fixture.item("item-2").deleted_at);
  assert.equal(fixture.queueCount(), 5);
  fixture.close();
});

test("completed checklist notes reject add, update, delete, and reorder mutations", async () => {
  const fixture = createDatabase();
  fixture.addNote("completed", { completed: 1 });
  fixture.native
    .prepare(
      `INSERT INTO checklist_items (id, note_id, content, position, created_at, updated_at)
     VALUES ('item-1', 'completed', 'Existing', 0, ?, ?)`,
    )
    .run(timestamp, timestamp);

  const operations = [
    () =>
      addChecklistItemToDatabase(
        fixture.database,
        {
          noteId: "completed",
          content: "New",
          accountId: null,
          itemId: "item-2",
          timestamp,
        },
        fixture.enqueueSnapshot,
      ),
    () =>
      updateChecklistItemInDatabase(
        fixture.database,
        "item-1",
        { content: "Changed" },
        null,
        fixture.enqueueSnapshot,
        timestamp,
      ),
    () =>
      deleteChecklistItemFromDatabase(
        fixture.database,
        "item-1",
        null,
        fixture.enqueueSnapshot,
        timestamp,
      ),
    () =>
      reorderChecklistItemsInDatabase(
        fixture.database,
        "completed",
        ["item-1"],
        null,
        fixture.enqueueSnapshot,
        timestamp,
      ),
  ];

  for (const operation of operations) {
    await assert.rejects(
      transaction(fixture.native, operation),
      /unchecked before changing/,
    );
  }
  assert.equal(fixture.item("item-1").content, "Existing");
  assert.equal(fixture.item("item-1").deleted_at, null);
  assert.equal(fixture.note("completed").revision, 1);
  assert.equal(fixture.queueCount(), 0);
  fixture.close();
});

test("missing, deleted, and wrong-owner checklist notes cannot be mutated", async () => {
  const fixture = createDatabase();
  fixture.addNote("deleted", { deletedAt: timestamp });
  fixture.addNote("owned", { accountId: "account-a" });

  await assert.rejects(
    transaction(fixture.native, () =>
      addChecklistItemToDatabase(
        fixture.database,
        {
          noteId: "missing",
          content: "New",
          accountId: null,
          itemId: "item-1",
          timestamp,
        },
        fixture.enqueueSnapshot,
      ),
    ),
    /not found or unavailable/,
  );

  await assert.rejects(
    transaction(fixture.native, () =>
      addChecklistItemToDatabase(
        fixture.database,
        {
          noteId: "deleted",
          content: "New",
          accountId: null,
          itemId: "item-2",
          timestamp,
        },
        fixture.enqueueSnapshot,
      ),
    ),
    /not found or unavailable/,
  );

  await assert.rejects(
    transaction(fixture.native, () =>
      addChecklistItemToDatabase(
        fixture.database,
        {
          noteId: "owned",
          content: "New",
          accountId: null,
          itemId: "item-3",
          timestamp,
        },
        fixture.enqueueSnapshot,
      ),
    ),
    /not found or unavailable/,
  );

  assert.equal(fixture.queueCount(), 0);
  fixture.close();
});

test("invalid checklist reorder leaves item positions and sync queue unchanged", async () => {
  const fixture = createDatabase();
  fixture.addNote("checklist");
  fixture.native
    .prepare(
      `INSERT INTO checklist_items (id, note_id, content, position, created_at, updated_at)
     VALUES ('item-1', 'checklist', 'One', 0, ?, ?), ('item-2', 'checklist', 'Two', 1, ?, ?)`,
    )
    .run(timestamp, timestamp, timestamp, timestamp);

  await assert.rejects(
    transaction(fixture.native, () =>
      reorderChecklistItemsInDatabase(
        fixture.database,
        "checklist",
        ["item-1"],
        null,
        fixture.enqueueSnapshot,
        timestamp,
      ),
    ),
    /every active item/,
  );

  assert.equal(fixture.item("item-1").position, 0);
  assert.equal(fixture.item("item-2").position, 1);
  assert.equal(fixture.note("checklist").revision, 1);
  assert.equal(fixture.queueCount(), 0);
  fixture.close();
});

test("failed snapshot enqueue rolls back checklist item and note changes", async () => {
  const fixture = createDatabase();
  fixture.addNote("checklist");
  const failingEnqueue = async () => {
    throw new Error("Snapshot queue failed");
  };

  await assert.rejects(
    transaction(fixture.native, () =>
      addChecklistItemToDatabase(
        fixture.database,
        {
          noteId: "checklist",
          content: "Will roll back",
          accountId: null,
          itemId: "item-1",
          timestamp,
        },
        failingEnqueue,
      ),
    ),
    /Snapshot queue failed/,
  );

  assert.equal(fixture.item("item-1"), undefined);
  assert.equal(fixture.note("checklist").revision, 1);
  assert.equal(fixture.queueCount(), 0);
  fixture.close();
});

test("failed snapshot enqueue preserves existing outbox rows and rolls back item edits", async () => {
  const fixture = createDatabase();
  fixture.addNote("checklist");
  fixture.native
    .prepare(
      `INSERT INTO checklist_items (id, note_id, content, position, created_at, updated_at)
     VALUES ('item-1', 'checklist', 'Original', 0, ?, ?)`,
    )
    .run(timestamp, timestamp);
  await transaction(fixture.native, () =>
    fixture.enqueueSnapshot(fixture.database, "checklist", null),
  );
  const before = fixture.queueCount();

  await assert.rejects(
    transaction(fixture.native, () =>
      updateChecklistItemInDatabase(
        fixture.database,
        "item-1",
        { content: "Changed" },
        null,
        async () => {
          throw new Error("Snapshot queue failed");
        },
        timestamp,
      ),
    ),
    /Snapshot queue failed/,
  );

  assert.equal(fixture.item("item-1").content, "Original");
  assert.equal(fixture.note("checklist").revision, 1);
  assert.equal(fixture.queueCount(), before);
  fixture.close();
});
