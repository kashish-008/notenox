import * as Crypto from "expo-crypto";
import {
  withDatabase,
  withDatabaseTransaction,
} from "../../database/database.js";
import { enqueueNoteSnapshot } from "./noteRepository.js";
import { validateChecklistItemContent } from "./noteValidation.js";
import {
  addChecklistItemToDatabase,
  deleteChecklistItemFromDatabase,
  mapChecklistItem,
  reorderChecklistItemsInDatabase,
  updateChecklistItemInDatabase,
} from "./checklistDatabaseOperations.js";

const now = () => new Date().toISOString();
const id = () => Crypto.randomUUID();

function owner(accountId) {
  if (accountId == null) return null;
  if (typeof accountId !== "string" || !accountId.trim()) {
    throw new TypeError("Account ID must be a non-empty string or null.");
  }
  return accountId.trim();
}

export async function listChecklistItems(noteId, { accountId = null } = {}) {
  const account = owner(accountId);
  return withDatabase(async (database) => {
    const parent = await database.getFirstAsync(
      `SELECT id, is_completed FROM notes
       WHERE id = ? AND account_id IS ? AND note_type = 'checklist' AND deleted_at IS NULL`,
      noteId,
      account,
    );
    if (!parent) throw new Error("Checklist note not found or unavailable.");
    const rows = await database.getAllAsync(
      `SELECT * FROM checklist_items
       WHERE note_id = ? AND deleted_at IS NULL
       ORDER BY position ASC, created_at ASC`,
      noteId,
    );
    return rows.map(mapChecklistItem);
  });
}

export async function addChecklistItem({
  noteId,
  content,
  accountId = null,
} = {}) {
  const account = owner(accountId);
  const text = validateChecklistItemContent(content);
  const itemId = id();
  const timestamp = now();

  return withDatabaseTransaction((database) =>
    addChecklistItemToDatabase(
      database,
      { noteId, content: text, accountId: account, itemId, timestamp },
      enqueueNoteSnapshot,
    ),
  );
}

export async function updateChecklistItem(
  itemId,
  changes,
  { accountId = null } = {},
) {
  if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
    throw new TypeError("Checklist item changes must be an object.");
  }
  const keys = Object.keys(changes);
  if (
    !keys.length ||
    keys.some((key) => !["content", "isCompleted"].includes(key))
  ) {
    throw new Error("Provide a supported checklist item field to update.");
  }
  const account = owner(accountId);
  return withDatabaseTransaction((database) =>
    updateChecklistItemInDatabase(
      database,
      itemId,
      changes,
      account,
      enqueueNoteSnapshot,
      now(),
    ),
  );
}

export async function deleteChecklistItem(itemId, { accountId = null } = {}) {
  const account = owner(accountId);
  return withDatabaseTransaction((database) =>
    deleteChecklistItemFromDatabase(
      database,
      itemId,
      account,
      enqueueNoteSnapshot,
      now(),
    ),
  );
}

export async function reorderChecklistItems(
  noteId,
  orderedIds,
  { accountId = null } = {},
) {
  const account = owner(accountId);
  return withDatabaseTransaction((database) =>
    reorderChecklistItemsInDatabase(
      database,
      noteId,
      orderedIds,
      account,
      enqueueNoteSnapshot,
      now(),
    ),
  );
}
