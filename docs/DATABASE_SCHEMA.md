# Notenox — Local Database Schema

**Status:** SQLite migrations 1–3 implemented; automated schema and checklist integration tests pass. Android runtime verification has been performed by the user; iOS verification remains pending.

SQLite is the source of truth for local note-taking. Schema versions are tracked in `schema_migrations`; applied migrations must not be edited. Add a new migration for schema changes.

## Tables

- `notes`: stable UUID, nullable account owner (`NULL` means guest), optional title, body, type, color token, completion state, archive timestamp, created/updated timestamps, soft-delete timestamp, and local revision.
- `checklist_items`: stable item UUID, parent note UUID, content, completion state, position, timestamps, and soft-delete timestamp.
- `sync_queue`: durable note-level outbox with unique operation ID, owner, operation type, JSON payload snapshot, base revision, retry metadata, and status.
- `sync_metadata`: account-scoped sync cursor and guest migration status.
- `app_settings`: local key/value preferences.
- `schema_migrations`: applied schema versions and timestamps.

Checklist mutations enqueue a complete parent-note snapshot so a future sync worker can apply note and checklist state together. Pending outbox operations for one note are coalesced while preserving the earliest base revision. A purge operation intentionally has no foreign key to notes so it survives local note deletion.

## Transaction rules

- Every note/checklist mutation and its outbox update are committed in one SQLite transaction.
- Foreign-key enforcement and WAL mode are enabled.
- Repository access is serialized through one application-level queue.
- User values are bound SQL parameters. Sort clauses are selected from a fixed whitelist.
- Text body line breaks are preserved.

## Completion lifecycle

- `is_completed` is a non-null boolean integer defaulting to `0`.
- Existing notes remain incomplete when migration 2 is applied.
- Completed notes stay in the Notes list and show a struck-through title and muted content. Title/body edits and checklist mutations remain blocked until unchecked; color changes are allowed.
- Completion changes are included in the note snapshot written to the sync outbox.
- Bulk completion validates the entire selection before changing rows and writes all completion changes and outbox snapshots within one transaction.

## Archive lifecycle

- `archived_at` is nullable; `NULL` means the note is not archived.
- Archive and unarchive changes are persisted with their note outbox snapshot in one transaction.
- Archived notes are excluded from the main Notes list and remain separate from Trash.

## Deletion lifecycle

- Delete: set `notes.deleted_at`; note and checklist items remain recoverable.
- Restore: clear `deleted_at` and enqueue the updated snapshot.
- Permanent delete: only allowed after Trash; enqueue a purge tombstone before deleting the local note. Cloud confirmation and cross-device tombstone retention remain future sync responsibilities.

## Limitations

Account authentication and switching are not implemented. The outbox is not a cloud backup and no sync worker exists. SQLite encryption is not enabled or claimed.
