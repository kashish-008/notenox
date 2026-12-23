import * as Crypto from "expo-crypto";
import { withDatabase, withDatabaseTransaction } from "../../database/database.js";
import { getRandomNoteColor } from "../../theme/tokens.js";
import {
  getNoteSortClause,
  normalizeOptionalTitle,
  validateTextBody
} from "./noteValidation.js";

const now = () => new Date().toISOString();
const id = () => Crypto.randomUUID();

function owner(accountId) {
  if (accountId == null) return null;
  if (typeof accountId !== "string" || !accountId.trim()) {
    throw new TypeError("Account ID must be a non-empty string or null.");
  }
  return accountId.trim();
}

function colorToken(value) {
  if (value == null) return "default";
  if (typeof value !== "string" || !value.trim()) {
    throw new TypeError("Note color must be a non-empty string.");
  }
  return value.trim();
}

export function mapNote(row) {
  if (!row) return null;
  return {
    id: row.id,
    accountId: row.account_id,
    title: row.title,
    body: row.body,
    type: row.note_type,
    color: row.color,
    isCompleted: Boolean(row.is_completed),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
    archivedAt: row.archived_at,
    revision: row.revision
  };
}

async function findNote(database, noteId, accountId) {
  return database.getFirstAsync(
    "SELECT * FROM notes WHERE id = ? AND account_id IS ?",
    noteId,
    accountId
  );
}

export async function enqueueNoteSnapshot(database, noteId, accountId, operationType = "upsert") {
  const note = await findNote(database, noteId, accountId);
  if (!note) throw new Error("Cannot queue a note that does not exist.");

  const previous = await database.getFirstAsync(
    `SELECT base_revision FROM sync_queue
     WHERE entity_type = 'note' AND entity_id = ? AND account_id IS ?
       AND status IN ('pending', 'failed')
     ORDER BY created_at ASC LIMIT 1`,
    noteId,
    accountId
  );
  const baseRevision = previous?.base_revision ?? (
    operationType === "purge" ? note.revision : Math.max(0, note.revision - 1)
  );

  await database.runAsync(
    `DELETE FROM sync_queue
     WHERE entity_type = 'note' AND entity_id = ? AND account_id IS ?
       AND status IN ('pending', 'failed')`,
    noteId,
    accountId
  );

  const payload = operationType === "purge"
    ? {
        schemaVersion: 1,
        noteId: note.id,
        accountId: note.account_id,
        revision: note.revision,
        purgedAt: now()
      }
    : {
        schemaVersion: 1,
        note: mapNote(note),
        checklistItems: (await database.getAllAsync(
          "SELECT * FROM checklist_items WHERE note_id = ? ORDER BY position ASC",
          noteId
        )).map((item) => ({
          id: item.id,
          noteId: item.note_id,
          content: item.content,
          isCompleted: Boolean(item.is_completed),
          position: item.position,
          createdAt: item.created_at,
          updatedAt: item.updated_at,
          deletedAt: item.deleted_at
        }))
      };

  await database.runAsync(
    `INSERT INTO sync_queue (
      id, operation_id, account_id, entity_type, entity_id,
      operation_type, payload, base_revision, created_at
    ) VALUES (?, ?, ?, 'note', ?, ?, ?, ?, ?)`,
    id(),
    id(),
    accountId,
    noteId,
    operationType,
    JSON.stringify(payload),
    baseRevision,
    now()
  );
}

async function getNoteWithChecklist(database, noteId, accountId) {
  const row = await findNote(database, noteId, accountId);
  if (!row) return null;
  const note = mapNote(row);
  if (note.type !== "checklist") return { ...note, checklistItems: [] };

  const items = await database.getAllAsync(
    `SELECT * FROM checklist_items
     WHERE note_id = ? AND deleted_at IS NULL
     ORDER BY position ASC, created_at ASC`,
    noteId
  );
  return {
    ...note,
    checklistItems: items.map((item) => ({
      id: item.id,
      noteId: item.note_id,
      content: item.content,
      isCompleted: Boolean(item.is_completed),
      position: item.position,
      createdAt: item.created_at,
      updatedAt: item.updated_at
    }))
  };
}

export async function createTextNote({
  title = null,
  body = "",
  color = getRandomNoteColor(),
  accountId = null
} = {}) {
  const noteId = id();
  const timestamp = now();
  const account = owner(accountId);

  await withDatabaseTransaction(async (database) => {
    await database.runAsync(
      `INSERT INTO notes (
        id, account_id, title, body, note_type, color,
        created_at, updated_at, revision
      ) VALUES (?, ?, ?, ?, 'text', ?, ?, ?, 1)`,
      noteId,
      account,
      normalizeOptionalTitle(title),
      validateTextBody(body),
      colorToken(color),
      timestamp,
      timestamp
    );
    await enqueueNoteSnapshot(database, noteId, account);
  });
  return noteId;
}

export async function createChecklistNote({
  title = null,
  color = getRandomNoteColor(),
  accountId = null
} = {}) {
  const noteId = id();
  const timestamp = now();
  const account = owner(accountId);

  await withDatabaseTransaction(async (database) => {
    await database.runAsync(
      `INSERT INTO notes (
        id, account_id, title, body, note_type, color,
        created_at, updated_at, revision
      ) VALUES (?, ?, ?, '', 'checklist', ?, ?, ?, 1)`,
      noteId,
      account,
      normalizeOptionalTitle(title),
      colorToken(color),
      timestamp,
      timestamp
    );
    await enqueueNoteSnapshot(database, noteId, account);
  });
  return noteId;
}

export async function getNoteById(noteId, { accountId = null } = {}) {
  const account = owner(accountId);
  return withDatabase((database) => getNoteWithChecklist(database, noteId, account));
}

export async function listNotes({ accountId = null, sortBy = "recent" } = {}) {
  const account = owner(accountId);
  const order = getNoteSortClause(sortBy);
  return withDatabase(async (database) => {
    const rows = await database.getAllAsync(
      `SELECT * FROM notes
       WHERE account_id IS ? AND deleted_at IS NULL AND archived_at IS NULL
       ORDER BY ${order}`,
      account
    );
    return rows.map((row) => ({ ...mapNote(row), checklistItems: [] }));
  });
}

export async function listAllNotes({ accountId = null, sortBy = "recent" } = {}) {
  const account = owner(accountId);
  const order = getNoteSortClause(sortBy);
  return withDatabase(async (database) => {
    const rows = await database.getAllAsync(
      `SELECT * FROM notes
       WHERE account_id IS ? AND deleted_at IS NULL
       ORDER BY ${order}`,
      account
    );
    return rows.map((row) => ({ ...mapNote(row), checklistItems: [] }));
  });
}

export async function listArchive({ accountId = null } = {}) {
  const account = owner(accountId);
  return withDatabase(async (database) => {
    const rows = await database.getAllAsync(
      `SELECT * FROM notes
       WHERE account_id IS ? AND deleted_at IS NULL AND archived_at IS NOT NULL
       ORDER BY archived_at DESC, updated_at DESC`,
      account
    );
    return rows.map((row) => ({ ...mapNote(row), checklistItems: [] }));
  });
}

export async function archiveNote(noteId, { accountId = null } = {}) {
  const account = owner(accountId);
  await withDatabaseTransaction(async (database) => {
    const current = await findNote(database, noteId, account);
    if (!current || current.deleted_at) throw new Error("Note not found or unavailable.");
    if (current.archived_at) return;
    const timestamp = now();
    await database.runAsync(
      `UPDATE notes SET archived_at = ?, revision = revision + 1
       WHERE id = ? AND account_id IS ?`,
      timestamp, noteId, account
    );
    await enqueueNoteSnapshot(database, noteId, account);
  });
}

export async function unarchiveNote(noteId, { accountId = null } = {}) {
  const account = owner(accountId);
  await withDatabaseTransaction(async (database) => {
    const current = await findNote(database, noteId, account);
    if (!current || current.deleted_at || !current.archived_at) {
      throw new Error("Archived note not found.");
    }
    await database.runAsync(
      `UPDATE notes SET archived_at = NULL, revision = revision + 1
       WHERE id = ? AND account_id IS ?`,
      noteId, account
    );
    await enqueueNoteSnapshot(database, noteId, account);
  });
  return getNoteById(noteId, { accountId: account });
}

export async function listTrash({ accountId = null } = {}) {
  const account = owner(accountId);
  return withDatabase(async (database) => {
    const rows = await database.getAllAsync(
      `SELECT * FROM notes
       WHERE account_id IS ? AND deleted_at IS NOT NULL
       ORDER BY deleted_at DESC`,
      account
    );
    return rows.map((row) => ({ ...mapNote(row), checklistItems: [] }));
  });
}

export async function setNotesCompletion(noteIds, isCompleted, { accountId = null } = {}) {
  if (!Array.isArray(noteIds) || noteIds.length === 0) {
    throw new TypeError("At least one note ID is required.");
  }
  if (noteIds.some((noteId) => typeof noteId !== "string" || !noteId.trim())) {
    throw new TypeError("Every note ID must be a non-empty string.");
  }
  if (new Set(noteIds).size !== noteIds.length) {
    throw new Error("Note IDs must be unique.");
  }
  if (typeof isCompleted !== "boolean") {
    throw new TypeError("Note completion state must be a boolean.");
  }

  const account = owner(accountId);

  await withDatabaseTransaction(async (database) => {
    const currentNotes = [];
    for (const noteId of noteIds) {
      const current = await findNote(database, noteId, account);
      if (!current || current.deleted_at) {
        throw new Error("One or more selected notes are unavailable.");
      }
      currentNotes.push(current);
    }

    const timestamp = now();
    for (const current of currentNotes) {
      if (Boolean(current.is_completed) === isCompleted) continue;

      await database.runAsync(
        `UPDATE notes SET is_completed = ?, updated_at = ?, revision = revision + 1
         WHERE id = ? AND account_id IS ?`,
        Number(isCompleted),
        timestamp,
        current.id,
        account
      );
      await enqueueNoteSnapshot(database, current.id, account);
    }
  });
}

export async function updateNote(noteId, changes, { accountId = null } = {}) {
  if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
    throw new TypeError("Note changes must be an object.");
  }
  const keys = Object.keys(changes);
  if (!keys.length || keys.some((key) => !["title", "body", "color", "isCompleted"].includes(key))) {
    throw new Error("Provide at least one supported note field to update.");
  }
  const account = owner(accountId);

  await withDatabaseTransaction(async (database) => {
    const current = await findNote(database, noteId, account);
    if (!current || current.deleted_at) throw new Error("Note not found or unavailable.");
    if (Object.hasOwn(changes, "isCompleted") && typeof changes.isCompleted !== "boolean") {
      throw new TypeError("Note completion state must be a boolean.");
    }
    if (
      current.is_completed &&
      (Object.hasOwn(changes, "title") ||
        Object.hasOwn(changes, "body") ||
        (Object.hasOwn(changes, "isCompleted") && changes.isCompleted !== false))
    ) {
      throw new Error("Completed notes must be unchecked before editing their content.");
    }
    if (current.note_type === "checklist" && Object.hasOwn(changes, "body")) {
      throw new Error("Checklist notes do not have an editable text body.");
    }

    const timestamp = now();
    await database.runAsync(
      `UPDATE notes SET title = ?, body = ?, color = ?, is_completed = ?,
       updated_at = ?, revision = revision + 1
       WHERE id = ? AND account_id IS ?`,
      Object.hasOwn(changes, "title") ? normalizeOptionalTitle(changes.title) : current.title,
      Object.hasOwn(changes, "body") ? validateTextBody(changes.body) : current.body,
      Object.hasOwn(changes, "color") ? colorToken(changes.color) : current.color,
      Object.hasOwn(changes, "isCompleted") ? Number(changes.isCompleted) : current.is_completed,
      timestamp,
      noteId,
      account
    );
    await enqueueNoteSnapshot(database, noteId, account);
  });
  return getNoteById(noteId, { accountId: account });
}

export async function deleteNote(noteId, { accountId = null } = {}) {
  const account = owner(accountId);
  await withDatabaseTransaction(async (database) => {
    const current = await findNote(database, noteId, account);
    if (!current || current.deleted_at) throw new Error("Note not found or already in Trash.");
    const timestamp = now();
    await database.runAsync(
      `UPDATE notes SET deleted_at = ?, revision = revision + 1
       WHERE id = ? AND account_id IS ?`,
      timestamp, noteId, account
    );
    await enqueueNoteSnapshot(database, noteId, account);
  });
}

export async function restoreNote(noteId, { accountId = null } = {}) {
  const account = owner(accountId);
  await withDatabaseTransaction(async (database) => {
    const current = await findNote(database, noteId, account);
    if (!current?.deleted_at) throw new Error("Deleted note not found.");
    await database.runAsync(
      `UPDATE notes SET deleted_at = NULL, updated_at = ?, revision = revision + 1
       WHERE id = ? AND account_id IS ?`,
      now(), noteId, account
    );
    await enqueueNoteSnapshot(database, noteId, account);
  });
  return getNoteById(noteId, { accountId: account });
}

export async function permanentlyDeleteNote(noteId, { accountId = null } = {}) {
  const account = owner(accountId);
  await withDatabaseTransaction(async (database) => {
    const current = await findNote(database, noteId, account);
    if (!current?.deleted_at) throw new Error("Move the note to Trash before permanently deleting it.");
    await enqueueNoteSnapshot(database, noteId, account, "purge");
    await database.runAsync(
      "DELETE FROM notes WHERE id = ? AND account_id IS ?",
      noteId, account
    );
  });
}
