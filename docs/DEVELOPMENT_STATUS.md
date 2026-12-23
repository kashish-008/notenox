# Development Status

**Last updated:** 2026-12-22  
**Active branch:** `feature/more-page-redesign`

## Completed

- [x] Initialization branch and root structure.
- [x] SQLite initialization and version 1 migration.
- [x] Notes, checklist items, sync outbox, sync metadata, app settings, and migration tracking tables.
- [x] Text note create/read/update/list operations.
- [x] Checklist note and item create/update/complete/delete/reorder operations.
- [x] Note Trash, restore, and permanent local deletion.
- [x] Local note changes and outbox snapshots committed transactionally.
- [x] Note completion persisted in SQLite migration 2 and included in note snapshots.
- [x] Note archive state persisted in SQLite migration 3 and included in note snapshots.
- [x] Archive and unarchive operations; archived notes are excluded from the main notes list and can be restored or moved to Trash.
- [x] Note editor view/edit mode, autosave, note colors, ruled writing surface, checklist rendering, in-note find count, overflow actions, and Trash action connected.
- [x] Completed notes show a struck-through title and muted content; editing and checklist mutations are blocked until unchecked.
- [x] Notes list shows completed-note title styling.
- [x] Unit and schema tests added; 9 tests passed in the local Node.js test environment.

## Pending

- [ ] Install dependencies and verify with `npx expo install --check`.
- [ ] Run Expo lint/static checks and app bundle.
- [ ] Build and test Android development client on user's physical device.
- [ ] Exercise repository operations against Expo SQLite on Android and verify persistence after app restart.
- [ ] Add repository-level integration tests for note and checklist mutations, ownership isolation, outbox coalescing, and Trash lifecycle.
- [ ] Verify the redesigned note editor on Android and iOS, including keyboard, double-tap, hardware back, and swipe-back behavior.
- [ ] Implement local search and sorting UI.
- [ ] Implement Google authentication and guest-to-account migration.
- [ ] Implement cloud sync worker, retries, revision checks, and conflict handling.
- [ ] Implement JSON backup, TXT export, and restore.
- [ ] Measure Android release build.
- [ ] Verify iOS build separately.

## Current implementation

The app initializes SQLite before rendering routes. The notes list, note editor, Archive and Trash screens are connected to the local SQLite repositories. Archive is separate from Trash and uses a persisted `archived_at` state. Note completion is persisted locally and included in queued note snapshots. The outbox is persisted, but no sync worker exists; queued changes are not cloud backups.

## Test status

Executed in a local Node.js 22.16 environment:

- Previous baseline: `npm test` — 9 tests passed, 0 failed. The new completion migration test has been added but not yet executed.
- `node --check` — passed for database initialization, migration, validation, and test modules.

Not executed for the editor/completion/archive changes: dependency installation, Expo compatibility check, Expo bundling/native compilation, repository integration tests, Android device tests, or iOS builds. GitHub Actions has no workflow runs for this branch. Schema tests use Node's built-in SQLite implementation and do not replace testing against `expo-sqlite` on Android.


## More page redesign

- [x] Keep Guest mode panel and existing More header.
- [x] Replace uneven three-column shortcut grid with a balanced three-shortcut row and grouped app actions.
- [x] Move Cloud sync information out of More; keep account and sync details in Settings.
- [x] Add Archive shortcut and functional Archive screen.
- [x] Keep Backup & Export visible as Coming soon.
- [ ] Run automated tests, Expo bundle checks, and Android device verification for this branch.
