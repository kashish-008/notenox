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
- [x] Branch cleanup checks: 22 tests passed in an isolated Node.js 22.16 harness using the current branch test and source logic.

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

Verification on 2026-12-23:

- 22 tests passed and 0 failed in an isolated Node.js 22.16 harness assembled from the current branch's migration, validation, operation, and test logic.
- The isolated harness is not a full checkout; the repository's `npm test` command has not been executed against the complete branch.
- GitHub Actions reports no workflow runs for the branch, and the repository currently has no `.github/workflows` directory.

Still required: run `npm test` in the actual frontend checkout, `npx expo install --check`, Expo bundling/native compilation, and Android physical-device verification. In particular, test autosave after rapid edits, immediate Back, swipe-back, background/resume, and save failures. iOS remains unverified. Node's built-in SQLite tests do not replace testing against `expo-sqlite` on Android.


## More page redesign

- [x] Keep Guest mode panel and existing More header.
- [x] Replace uneven three-column shortcut grid with a balanced three-shortcut row and grouped app actions.
- [x] Move Cloud sync information out of More; keep account and sync details in Settings.
- [x] Add Archive shortcut and functional Archive screen.
- [x] Keep Backup & Export visible as Coming soon.
- [ ] Run automated tests, Expo bundle checks, and Android device verification for this branch.
