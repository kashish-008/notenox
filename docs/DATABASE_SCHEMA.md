# Notenox — Local Database Schema

**Status:** Migrations 1–2 implemented; native-device verification pending.

SQLite is the source of truth for local note-taking. Schema versions are tracked in `schema_migrations`; applied migrations must not be edited. Add a new migration for schema changes.

## Tables

- `notes`: stable UUID, nullable account owner (NULL means guest), optional title, body, type, color token, completion state, timestamps, soft-delete timestamp, and local revision.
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
- Completed notes stay in the Notes list, show a struck-through title and muted content, and cannot be edited until unchecked.
- Completion changes are included in the note snapshot written to the sync outbox.

## Deletion lifecycle

- Delete: set `notes.deleted_at`; note and checklist items remain recoverable.
- Restore: clear `deleted_at` and enqueue the updated snapshot.
- Permanent delete: only allowed after Trash; enqueue a purge tombstone before deleting the local note. Cloud confirmation and cross-device tombstone retention remain future sync responsibilities.

## Limitations

Account authentication and switching are not implemented. The outbox is not a cloud backup and no sync worker exists. SQLite encryption is not enabled or claimed.
