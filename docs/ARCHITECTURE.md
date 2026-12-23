# Notenox — Technical Architecture

**Status:** Local persistence foundation implemented; cloud architecture remains planned.

## Boundaries

- `frontend/`: Expo React Native application.
- `backend/`: Supabase migrations, policies, and justified backend functions.
- `docs/`: product and engineering documentation.

A standalone Express/Node API is not part of the initial design.

## Technology direction

React Native, Expo SDK 58, JavaScript, Expo Router, Hermes, `expo-sqlite`, Supabase PostgreSQL/Auth, Google identity provider, `expo-secure-store`, EAS Build, and Lucide React Native. Expo SDK 58 targets React Native 0.88 and React 19.3. Use Expo's installer to align native package versions.

## Layers

1. **Presentation:** notes, editor, checklist, search, Trash, settings, account screens.
2. **Application:** note/checklist operations, search, sorting, account lifecycle, backup, and sync coordination.
3. **Local data:** SQLite stores notes, checklist items, pending sync operations, metadata, and local settings.
4. **Cloud:** Supabase authentication, PostgreSQL, and RLS. Cloud availability is optional for core note-taking.

## Local persistence implementation

- Database file: `notenox.db`.
- Versioned schema migrations.
- WAL mode and foreign-key enforcement.
- Serialized repository access.
- Transactional note/checklist changes and outbox snapshots.
- UUIDs generated through `expo-crypto`.
- Guest records use `account_id = NULL`.

See [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) for table definitions and deletion semantics.

## Synchronization boundary

The local outbox stores note-level snapshots including checklist items. Pending operations for a note are coalesced while preserving the earliest pending base revision. A purge operation remains after the local note row is physically deleted.

No sync worker is implemented. Queued changes are not cloud backups and must not be presented as synchronized.

## Authentication storage

Use Supabase Auth with Google identity and secure session persistence. Before implementation, verify a supported storage adapter for actual Supabase session payloads on both platforms.

## Platform verification

Android physical-device testing is the primary available path. Do not mark iOS verified until an actual iOS build and device/simulator test is completed.


## Editor persistence and note operations

- Bulk note completion is handled by one repository transaction. The selected notes are validated before updates begin, and each changed note receives a refreshed outbox snapshot in that same transaction.
- Completed notes may change color; title and body edits remain blocked until the note is unchecked.
- Editor draft writes are serialized. The latest queued draft is retained, failed writes can be retried, and explicit flushes clear the pending debounce timer before saving.
- Editor navigation and app background transitions request a draft flush. The user has verified the listed autosave, Back, background/resume, completion, and appearance scenarios on an Android physical device. iOS behavior and production release builds remain unverified.
