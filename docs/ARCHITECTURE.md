# Notenox — Technical Architecture

**Status:** Offline-first local application implemented; cloud architecture remains planned.

## Repository boundaries

- `frontend/`: Expo React Native application, local database, repositories, and tests.
- `backend/`: reserved for Supabase migrations, policies, and justified backend functions.
- `docs/`: product and engineering documentation.

A standalone Express/Node API is not part of the initial design.

## Technology

React Native, Expo SDK 58, JavaScript, Expo Router, Hermes, `expo-sqlite`, Supabase (planned), Google identity provider (planned), `expo-secure-store`, EAS Build, and Lucide React Native. The current frontend package targets React Native 0.88 and React 19.3. Use Expo's installer to align native package versions.

## Application layers

1. **Presentation:** notes list, editor, checklist, Archive, Trash, More, and Settings screens.
2. **Application:** note/checklist operations, validation, sorting, date formatting, selection, note locking, and autosave coordination.
3. **Local data:** SQLite stores notes, checklist items, pending sync operations, metadata, and local settings.
4. **Cloud (planned):** Supabase authentication, PostgreSQL, and RLS. Cloud availability must remain optional for core note-taking.

## Local persistence

- Database file: `notenox.db`.
- Versioned schema migrations (currently versions 1–3).
- WAL mode and foreign-key enforcement.
- Serialized repository access.
- Transactional note/checklist changes and outbox snapshots.
- UUIDs generated through `expo-crypto`.
- Guest records use `account_id = NULL`.

See [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) for table definitions and deletion semantics.

## Synchronization boundary

The local outbox stores note-level snapshots including checklist items. Pending operations for a note are coalesced while preserving the earliest pending base revision. A purge operation remains after the local note row is physically deleted.

**No sync worker is implemented.** Queued changes are not cloud backups and must not be presented as synchronized.

## Authentication and account storage

Supabase Auth with Google identity and secure session persistence is planned, not implemented. Before implementation, verify a supported storage adapter for actual Supabase session payloads on both platforms. Guest notes must remain usable without an account.

## Editor persistence and note operations

- Bulk note completion validates the selected notes before applying changes and writes changed note snapshots transactionally.
- Completed notes may change color; title/body edits and checklist mutations remain blocked until the note is unchecked.
- Editor draft writes are serialized. The latest queued draft is retained, failed writes can be retried, and explicit flushes clear the pending debounce timer before saving.
- The test suite covers draft queue serialization, reverted drafts, failed-write recovery, and explicit flush behavior.
- Checklist database operations are separated from repository adapters and covered by SQLite integration tests for mutations, ownership, completion restrictions, reorder validation, and outbox rollback behavior.

## Verification boundaries

On 2026-12-23, the user ran 47 tests successfully, with 99.62% line, 93.29% branch, and 100% function coverage. Expo Doctor passed 20/20 checks and Expo dependency validation passed. These checks do not establish a production release build or iOS runtime compatibility.

Android physical-device testing is the primary available runtime path. Do not mark iOS verified until an actual iOS build and device/simulator test is completed.
