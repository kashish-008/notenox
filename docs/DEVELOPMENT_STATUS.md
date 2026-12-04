# Development Status

**Last updated:** 2026-12-04  
**Active branch:** `feature/project-initialization`

## Completed

- [x] Initialization branch and root structure.
- [x] SQLite initialization and version 1 migration.
- [x] Notes, checklist items, sync outbox, sync metadata, app settings, and migration tracking tables.
- [x] Text note create/read/update/list operations.
- [x] Checklist note and item create/update/complete/delete/reorder operations.
- [x] Note Trash, restore, and permanent local deletion.
- [x] Local note changes and outbox snapshots committed transactionally.
- [x] Unit and schema tests added; 9 tests passed in the local Node.js test environment.

## Pending

- [ ] Install dependencies and verify with `npx expo install --check`.
- [ ] Run Expo lint/static checks and app bundle.
- [ ] Build and test Android development client on user's physical device.
- [ ] Exercise repository operations against Expo SQLite on Android and verify persistence after app restart.
- [ ] Add repository-level integration tests for note and checklist mutations, ownership isolation, outbox coalescing, and Trash lifecycle.
- [ ] Implement notes list/editor UI and connect it to the repository.
- [ ] Implement local search and sorting UI.
- [ ] Implement Google authentication and guest-to-account migration.
- [ ] Implement cloud sync worker, retries, revision checks, and conflict handling.
- [ ] Implement JSON backup, TXT export, and restore.
- [ ] Measure Android release build.
- [ ] Verify iOS build separately.

## Current implementation

The app initializes SQLite before rendering routes. The notes route remains a placeholder and is not connected to the repository. The outbox is persisted, but no sync worker exists; queued changes are not cloud backups.

## Test status

Executed in a local Node.js 22.16 environment:

- `npm test` — 9 tests passed, 0 failed.
- `node --check` — passed for database initialization, migration, validation, and test modules.

Not executed: dependency installation, Expo compatibility check, Expo bundling/native compilation, repository integration tests, Android device tests, or iOS builds. Schema tests use Node's built-in SQLite implementation and do not replace testing against `expo-sqlite` on Android.
