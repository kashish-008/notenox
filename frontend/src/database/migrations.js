export const DATABASE_MIGRATIONS = [
  {
    version: 1,
    name: "initial_local_data",
    sql: `
      CREATE TABLE notes (
        id TEXT PRIMARY KEY NOT NULL,
        account_id TEXT,
        title TEXT,
        body TEXT NOT NULL DEFAULT '',
        note_type TEXT NOT NULL CHECK (note_type IN ('text', 'checklist')),
        color TEXT NOT NULL DEFAULT 'default',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1)
      );
      CREATE INDEX notes_account_updated_idx
        ON notes (account_id, deleted_at, updated_at DESC);
      CREATE INDEX notes_account_created_idx
        ON notes (account_id, deleted_at, created_at DESC);

      CREATE TABLE checklist_items (
        id TEXT PRIMARY KEY NOT NULL,
        note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
        content TEXT NOT NULL,
        is_completed INTEGER NOT NULL DEFAULT 0 CHECK (is_completed IN (0, 1)),
        position INTEGER NOT NULL DEFAULT 0 CHECK (position >= 0),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );
      CREATE INDEX checklist_items_note_position_idx
        ON checklist_items (note_id, deleted_at, position ASC);

      CREATE TABLE sync_queue (
        id TEXT PRIMARY KEY NOT NULL,
        operation_id TEXT NOT NULL UNIQUE,
        account_id TEXT,
        entity_type TEXT NOT NULL CHECK (entity_type = 'note'),
        entity_id TEXT NOT NULL,
        operation_type TEXT NOT NULL CHECK (operation_type IN ('upsert', 'purge')),
        payload TEXT NOT NULL,
        base_revision INTEGER NOT NULL DEFAULT 0 CHECK (base_revision >= 0),
        created_at TEXT NOT NULL,
        retry_count INTEGER NOT NULL DEFAULT 0 CHECK (retry_count >= 0),
        last_error TEXT,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'failed'))
      );
      CREATE INDEX sync_queue_status_created_idx ON sync_queue (status, created_at ASC);
      CREATE INDEX sync_queue_entity_idx
        ON sync_queue (account_id, entity_type, entity_id, status);

      CREATE TABLE sync_metadata (
        account_id TEXT PRIMARY KEY NOT NULL,
        last_successful_sync TEXT,
        last_download_cursor TEXT,
        migration_status TEXT NOT NULL DEFAULT 'not_started',
        schema_version INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE app_settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `,
  },
  {
    version: 2,
    name: "add_note_completion_state",
    sql: `
      ALTER TABLE notes
      ADD COLUMN is_completed INTEGER NOT NULL DEFAULT 0
      CHECK (is_completed IN (0, 1));
    `,
  },
  {
    version: 3,
    name: "add_note_archive_state",
    sql: `
      ALTER TABLE notes
      ADD COLUMN archived_at TEXT;
      CREATE INDEX notes_account_archive_idx
        ON notes (account_id, archived_at DESC, updated_at DESC);
    `,
  },
];
