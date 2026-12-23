function sameDraft(left, right) {
  return Boolean(
    left && right && left.title === right.title && left.body === right.body,
  );
}

export function validateNoteIds(noteIds) {
  if (!Array.isArray(noteIds) || noteIds.length === 0) {
    throw new TypeError("At least one note ID is required.");
  }
  if (noteIds.some((noteId) => typeof noteId !== "string" || !noteId.trim())) {
    throw new TypeError("Every note ID must be a non-empty string.");
  }
  if (new Set(noteIds).size !== noteIds.length) {
    throw new Error("Note IDs must be unique.");
  }
  return noteIds;
}

export function assertNoteChangesAllowed(current, changes) {
  if (
    current.is_completed &&
    (Object.hasOwn(changes, "title") ||
      Object.hasOwn(changes, "body") ||
      (Object.hasOwn(changes, "isCompleted") && changes.isCompleted !== false))
  ) {
    throw new Error(
      "Completed notes must be unchecked before editing their content.",
    );
  }
}

export async function setNotesCompletionInDatabase(
  database,
  noteIds,
  isCompleted,
  accountId,
  enqueueSnapshot,
  timestamp = new Date().toISOString(),
) {
  validateNoteIds(noteIds);
  if (typeof isCompleted !== "boolean") {
    throw new TypeError("Note completion state must be a boolean.");
  }
  if (typeof enqueueSnapshot !== "function") {
    throw new TypeError("A note snapshot callback is required.");
  }

  const currentNotes = [];
  for (const noteId of noteIds) {
    const current = await database.getFirstAsync(
      "SELECT * FROM notes WHERE id = ? AND account_id IS ?",
      noteId,
      accountId,
    );
    if (!current || current.deleted_at) {
      throw new Error("One or more selected notes are unavailable.");
    }
    currentNotes.push(current);
  }

  for (const current of currentNotes) {
    if (Boolean(current.is_completed) === isCompleted) continue;

    await database.runAsync(
      `UPDATE notes SET is_completed = ?, updated_at = ?, revision = revision + 1
       WHERE id = ? AND account_id IS ?`,
      Number(isCompleted),
      timestamp,
      current.id,
      accountId,
    );
    await enqueueSnapshot(database, current.id, accountId);
  }
}

export function enqueueDraftSave(queueRef, lastQueuedDraftRef, draft, save) {
  if (!queueRef?.current || !lastQueuedDraftRef || typeof save !== "function") {
    throw new TypeError("Draft save queue dependencies are invalid.");
  }
  if (
    !draft ||
    typeof draft.title !== "string" ||
    typeof draft.body !== "string"
  ) {
    throw new TypeError("A draft must contain string title and body values.");
  }

  if (sameDraft(lastQueuedDraftRef.current, draft)) {
    return { queued: false, promise: queueRef.current };
  }

  const snapshot = { title: draft.title, body: draft.body };
  lastQueuedDraftRef.current = snapshot;
  const write = queueRef.current
    .catch(() => undefined)
    .then(() => save(snapshot));
  queueRef.current = write;

  write.catch(() => {
    if (sameDraft(lastQueuedDraftRef.current, snapshot)) {
      lastQueuedDraftRef.current = null;
    }
  });

  return { queued: true, promise: write };
}

export function flushScheduledDraft({
  timerRef,
  latestDraftRef,
  persistDraft,
  clearTimer = clearTimeout,
}) {
  if (!timerRef || !latestDraftRef || typeof persistDraft !== "function") {
    throw new TypeError("Draft flush dependencies are invalid.");
  }

  if (timerRef.current !== null) {
    clearTimer(timerRef.current);
    timerRef.current = null;
  }

  return persistDraft(latestDraftRef.current);
}
