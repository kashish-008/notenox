# Development Status

**Last updated:** 2026-12-23  
**Active branch:** `chore/code-cleanup`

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
- [x] Unit and schema tests added for migrations, note validation, bulk completion atomicity, completed-note edit rules, and autosave queue behavior.
- [x] Full frontend test suite: 22 tests passed, 0 failed (`npm test`, user-verified).

## Pending

- [x] Expo dependency compatibility check: `npx expo install --check` passed.
- [x] Expo Doctor: 20/20 checks passed. Production bundle/native release build has not been verified.
- [x] Android development client tested on the user's physical device.
- [x] Android runtime scenarios passed: autosave/reopen, rapid edit followed by Back, background/resume, completed-note recoloring and edit restrictions, unchecking, and appearance-mode behavior.
- [ ] Add repository-level integration tests for note and checklist mutations, ownership isolation, outbox coalescing, and Trash lifecycle.
- [ ] Verify iOS build and runtime behavior; Android runtime scenarios listed above were user-tested successfully.
- [ ] Implement local search and sorting UI.
- [ ] Implement Google authentication and guest-to-account migration.
- [ ] Implement cloud sync worker, retries, revision checks, and conflict handling.
- [ ] Implement JSON backup, TXT export, and restore.
- [ ] Measure Android release build.
- [ ] Verify iOS build separately.

## Current implementation

The app initializes SQLite before rendering routes. The notes list, note editor, Archive and Trash screens are connected to the local SQLite repositories. Archive is separate from Trash and uses a persisted `archived_at` state. Note completion is persisted locally and included in queued note snapshots. The outbox is persisted, but no sync worker exists; queued changes are not cloud backups.

## Test status

Verification on 2026-12-23:

- Full frontend test suite: 22 passed, 0 failed (`npm test`, confirmed by the user).
- `npx expo install --check`: passed.
- `npx expo-doctor`: 20/20 checks passed.
- Android development-client runtime scenarios: passed on the user's physical device, including autosave/reopen, rapid edits followed by Back, background/resume, completed-note color changes and content restrictions, unchecking, and appearance-mode behavior.
- A production release bundle/build and iOS build/device verification have not been confirmed.
- GitHub Actions has no workflow runs for this branch; the repository has no `.github/workflows` directory.


## More page redesign

- [x] Keep Guest mode panel and existing More header.
- [x] Replace uneven three-column shortcut grid with a balanced three-shortcut row and grouped app actions.
- [x] Move Cloud sync information out of More; keep account and sync details in Settings.
- [x] Add Archive shortcut and functional Archive screen.
- [x] Keep Backup & Export visible as Coming soon.
- [x] Run automated tests, Expo compatibility/doctor checks, and Android runtime verification for this branch.
