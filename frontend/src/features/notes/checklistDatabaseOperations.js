import {
  validateChecklistItemContent,
  validateChecklistOrder,
} from "./noteValidation.js";
import { assertChecklistNoteMutable } from "./checklistOperations.js";

async function touchNote(
  database,
  noteId,
  accountId,
  timestamp,
  enqueueSnapshot,
) {
  const result = await database.runAsync(
    `UPDATE notes SET updated_at = ?, revision = revision + 1
     WHERE id = ? AND account_id IS ? AND note_type = 'checklist'
       AND deleted_at IS NULL AND is_completed = 0`,
    timestamp,
    noteId,
    accountId,
  );
  if (!result.changes)
    throw new Error("Checklist note not found or unavailable.");
  await enqueueSnapshot(database, noteId, accountId);
}

async function findItem(database, itemId, accountId) {
  return database.getFirstAsync(
    `SELECT items.*, notes.is_completed AS note_is_completed FROM checklist_items AS items
     INNER JOIN notes ON notes.id = items.note_id
     WHERE items.id = ? AND notes.account_id IS ?
       AND notes.deleted_at IS NULL AND items.deleted_at IS NULL`,
    itemId,
    accountId,
  );
}

export function mapChecklistItem(row) {
  if (!row) return null;
  return {
    id: row.id,
    noteId: row.note_id,
    content: row.content,
    isCompleted: Boolean(row.is_completed),
    position: row.position,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function addChecklistItemToDatabase(
  database,
  { noteId, content, accountId, itemId, timestamp },
  enqueueSnapshot,
) {
  const text = validateChecklistItemContent(content);
  const parent = await database.getFirstAsync(
    `SELECT id, is_completed FROM notes
     WHERE id = ? AND account_id IS ? AND note_type = 'checklist' AND deleted_at IS NULL`,
    noteId,
    accountId,
  );
  if (!parent) throw new Error("Checklist note not found or unavailable.");
  assertChecklistNoteMutable(parent);

  const next = await database.getFirstAsync(
    `SELECT COALESCE(MAX(position), -1) + 1 AS position
     FROM checklist_items WHERE note_id = ? AND deleted_at IS NULL`,
    noteId,
  );
  await database.runAsync(
    `INSERT INTO checklist_items (
      id, note_id, content, is_completed, position, created_at, updated_at
    ) VALUES (?, ?, ?, 0, ?, ?, ?)`,
    itemId,
    noteId,
    text,
    next.position,
    timestamp,
    timestamp,
  );
  await touchNote(database, noteId, accountId, timestamp, enqueueSnapshot);
  return mapChecklistItem(
    await database.getFirstAsync(
      "SELECT * FROM checklist_items WHERE id = ?",
      itemId,
    ),
  );
}

export async function updateChecklistItemInDatabase(
  database,
  itemId,
  changes,
  accountId,
  enqueueSnapshot,
  timestamp,
) {
  const current = await findItem(database, itemId, accountId);
  if (!current) throw new Error("Checklist item not found or unavailable.");
  assertChecklistNoteMutable({ is_completed: current.note_is_completed });
  const content = Object.hasOwn(changes, "content")
    ? validateChecklistItemContent(changes.content)
    : current.content;
  const completed = Object.hasOwn(changes, "isCompleted")
    ? changes.isCompleted
    : Boolean(current.is_completed);
  if (typeof completed !== "boolean")
    throw new TypeError("Completion state must be a boolean.");

  await database.runAsync(
    `UPDATE checklist_items
     SET content = ?, is_completed = ?, updated_at = ?
     WHERE id = ?`,
    content,
    Number(completed),
    timestamp,
    itemId,
  );
  await touchNote(
    database,
    current.note_id,
    accountId,
    timestamp,
    enqueueSnapshot,
  );
  return mapChecklistItem(
    await database.getFirstAsync(
      "SELECT * FROM checklist_items WHERE id = ?",
      itemId,
    ),
  );
}

export async function deleteChecklistItemFromDatabase(
  database,
  itemId,
  accountId,
  enqueueSnapshot,
  timestamp,
) {
  const current = await findItem(database, itemId, accountId);
  if (!current) throw new Error("Checklist item not found or unavailable.");
  assertChecklistNoteMutable({ is_completed: current.note_is_completed });
  await database.runAsync(
    "UPDATE checklist_items SET deleted_at = ?, updated_at = ? WHERE id = ?",
    timestamp,
    timestamp,
    itemId,
  );
  await touchNote(
    database,
    current.note_id,
    accountId,
    timestamp,
    enqueueSnapshot,
  );
}

export async function reorderChecklistItemsInDatabase(
  database,
  noteId,
  orderedIds,
  accountId,
  enqueueSnapshot,
  timestamp,
) {
  const parent = await database.getFirstAsync(
    `SELECT id, is_completed FROM notes
     WHERE id = ? AND account_id IS ? AND note_type = 'checklist' AND deleted_at IS NULL`,
    noteId,
    accountId,
  );
  if (!parent) throw new Error("Checklist note not found or unavailable.");
  assertChecklistNoteMutable(parent);
  const rows = await database.getAllAsync(
    "SELECT id FROM checklist_items WHERE note_id = ? AND deleted_at IS NULL ORDER BY position ASC",
    noteId,
  );
  validateChecklistOrder(
    rows.map((row) => row.id),
    orderedIds,
  );

  for (const [position, itemId] of orderedIds.entries()) {
    await database.runAsync(
      "UPDATE checklist_items SET position = ?, updated_at = ? WHERE id = ? AND note_id = ?",
      position,
      timestamp,
      itemId,
      noteId,
    );
  }
  await touchNote(database, noteId, accountId, timestamp, enqueueSnapshot);
}
