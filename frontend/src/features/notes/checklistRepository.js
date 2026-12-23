import * as Crypto from "expo-crypto";
import { withDatabase, withDatabaseTransaction } from "../../database/database.js";
import { enqueueNoteSnapshot } from "./noteRepository.js";
import { validateChecklistItemContent, validateChecklistOrder } from "./noteValidation.js";
import { assertChecklistNoteMutable } from "./checklistOperations.js";

const now = () => new Date().toISOString();
const id = () => Crypto.randomUUID();

function owner(accountId) {
  if (accountId == null) return null;
  if (typeof accountId !== "string" || !accountId.trim()) {
    throw new TypeError("Account ID must be a non-empty string or null.");
  }
  return accountId.trim();
}

async function touchNote(database, noteId, accountId, timestamp) {
  const result = await database.runAsync(
    `UPDATE notes SET updated_at = ?, revision = revision + 1
     WHERE id = ? AND account_id IS ? AND note_type = 'checklist'
       AND deleted_at IS NULL AND is_completed = 0`,
    timestamp, noteId, accountId
  );
  if (!result.changes) throw new Error("Checklist note not found or unavailable.");
  await enqueueNoteSnapshot(database, noteId, accountId);
}

async function findItem(database, itemId, accountId) {
  return database.getFirstAsync(
    `SELECT items.*, notes.is_completed AS note_is_completed FROM checklist_items AS items
     INNER JOIN notes ON notes.id = items.note_id
     WHERE items.id = ? AND notes.account_id IS ?
       AND notes.deleted_at IS NULL AND items.deleted_at IS NULL`,
    itemId, accountId
  );
}

function mapItem(row) {
  return {
    id: row.id,
    noteId: row.note_id,
    content: row.content,
    isCompleted: Boolean(row.is_completed),
    position: row.position,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export async function listChecklistItems(noteId, { accountId = null } = {}) {
  const account = owner(accountId);
  return withDatabase(async (database) => {
    const parent = await database.getFirstAsync(
      `SELECT id, is_completed FROM notes
       WHERE id = ? AND account_id IS ? AND note_type = 'checklist' AND deleted_at IS NULL`,
      noteId, account
    );
    if (!parent) throw new Error("Checklist note not found or unavailable.");
    assertChecklistNoteMutable(parent);
    const rows = await database.getAllAsync(
      `SELECT * FROM checklist_items
       WHERE note_id = ? AND deleted_at IS NULL
       ORDER BY position ASC, created_at ASC`,
      noteId
    );
    return rows.map(mapItem);
  });
}

export async function addChecklistItem({ noteId, content, accountId = null } = {}) {
  const account = owner(accountId);
  const text = validateChecklistItemContent(content);
  const itemId = id();
  const timestamp = now();

  await withDatabaseTransaction(async (database) => {
    const parent = await database.getFirstAsync(
      `SELECT id, is_completed FROM notes
       WHERE id = ? AND account_id IS ? AND note_type = 'checklist' AND deleted_at IS NULL`,
      noteId, account
    );
    if (!parent) throw new Error("Checklist note not found or unavailable.");
    assertChecklistNoteMutable(parent);

    const next = await database.getFirstAsync(
      `SELECT COALESCE(MAX(position), -1) + 1 AS position
       FROM checklist_items WHERE note_id = ? AND deleted_at IS NULL`,
      noteId
    );
    await database.runAsync(
      `INSERT INTO checklist_items (
        id, note_id, content, is_completed, position, created_at, updated_at
      ) VALUES (?, ?, ?, 0, ?, ?, ?)`,
      itemId, noteId, text, next.position, timestamp, timestamp
    );
    await touchNote(database, noteId, account, timestamp);
  });
  return withDatabase(async (database) => mapItem(
    await database.getFirstAsync("SELECT * FROM checklist_items WHERE id = ?", itemId)
  ));
}

export async function updateChecklistItem(itemId, changes, { accountId = null } = {}) {
  if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
    throw new TypeError("Checklist item changes must be an object.");
  }
  const keys = Object.keys(changes);
  if (!keys.length || keys.some((key) => !["content", "isCompleted"].includes(key))) {
    throw new Error("Provide a supported checklist item field to update.");
  }
  const account = owner(accountId);

  await withDatabaseTransaction(async (database) => {
    const current = await findItem(database, itemId, account);
    if (!current) throw new Error("Checklist item not found or unavailable.");
    assertChecklistNoteMutable({ is_completed: current.note_is_completed });
    const content = Object.hasOwn(changes, "content")
      ? validateChecklistItemContent(changes.content)
      : current.content;
    const completed = Object.hasOwn(changes, "isCompleted")
      ? changes.isCompleted
      : Boolean(current.is_completed);
    if (typeof completed !== "boolean") throw new TypeError("Completion state must be a boolean.");

    const timestamp = now();
    await database.runAsync(
      `UPDATE checklist_items
       SET content = ?, is_completed = ?, updated_at = ?
       WHERE id = ?`,
      content, Number(completed), timestamp, itemId
    );
    await touchNote(database, current.note_id, account, timestamp);
  });
  return withDatabase(async (database) => mapItem(
    await database.getFirstAsync("SELECT * FROM checklist_items WHERE id = ?", itemId)
  ));
}

export async function deleteChecklistItem(itemId, { accountId = null } = {}) {
  const account = owner(accountId);
  await withDatabaseTransaction(async (database) => {
    const current = await findItem(database, itemId, account);
    if (!current) throw new Error("Checklist item not found or unavailable.");
    assertChecklistNoteMutable({ is_completed: current.note_is_completed });
    const timestamp = now();
    await database.runAsync(
      "UPDATE checklist_items SET deleted_at = ?, updated_at = ? WHERE id = ?",
      timestamp, timestamp, itemId
    );
    await touchNote(database, current.note_id, account, timestamp);
  });
}

export async function reorderChecklistItems(noteId, orderedIds, { accountId = null } = {}) {
  const account = owner(accountId);
  await withDatabaseTransaction(async (database) => {
    const parent = await database.getFirstAsync(
      `SELECT id, is_completed FROM notes
       WHERE id = ? AND account_id IS ? AND note_type = 'checklist' AND deleted_at IS NULL`,
      noteId, account
    );
    if (!parent) throw new Error("Checklist note not found or unavailable.");
    assertChecklistNoteMutable(parent);
    const rows = await database.getAllAsync(
      "SELECT id FROM checklist_items WHERE note_id = ? AND deleted_at IS NULL ORDER BY position ASC",
      noteId
    );
    validateChecklistOrder(rows.map((row) => row.id), orderedIds);

    const timestamp = now();
    for (const [position, itemId] of orderedIds.entries()) {
      await database.runAsync(
        "UPDATE checklist_items SET position = ?, updated_at = ? WHERE id = ? AND note_id = ?",
        position, timestamp, itemId, noteId
      );
    }
    await touchNote(database, noteId, account, timestamp);
  });
}
