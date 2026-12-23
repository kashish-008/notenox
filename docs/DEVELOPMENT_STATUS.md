# Development Status

**Last updated:** 2026-12-23  
**Active branch:** `chore/code-cleanup`

## Implemented

- [x] Expo SDK 58 frontend with Expo Router.
- [x] SQLite initialization, WAL mode, foreign-key enforcement, and schema migrations 1–3.
- [x] Notes, checklist items, sync outbox, sync metadata, app settings, and migration tracking tables.
- [x] Text and checklist note repositories with local create/read/update/list operations.
- [x] Checklist item create, edit, complete, delete, and reorder operations.
- [x] Transactional local note/checklist changes with durable outbox snapshots.
- [x] Note Trash, restore, and permanent local deletion.
- [x] Archive and unarchive operations with a persisted archive state.
- [x] Note completion state and bulk completion validation/transaction handling.
- [x] Editor view/edit behavior and serialized draft autosave queue.
- [x] Note colors, checklist rendering, in-note find count, and editor actions.
- [x] Completed-note content and checklist mutation restrictions; color changes remain allowed.
- [x] Notes list, Archive, Trash, More, and Settings screens.
- [x] Local note-lock operations using SecureStore.
- [x] Extracted reusable note list row, color picker, selection hook, and date formatting helpers.
- [x] Focused tests for note validation, sorting, note operations, lock lifecycle, autosave queue, database migrations, and checklist SQLite operations.
- [x] Cleanup work on `chore/code-cleanup`; `main` has not been merged or modified as part of this work.

## Pending product work

- [ ] Full search across notes, bodies, and checklist items.
- [ ] Google authentication and guest-to-account migration.
- [ ] Cloud sync worker, retries, revision checks, and conflict handling.
- [ ] Restorable JSON backup, TXT export, and restore.
- [ ] Measure Android release artifact size and performance.
- [ ] Verify production Android release build.
- [ ] Verify iOS build and runtime behavior.

## Architecture and data limitations

The local SQLite database is the source of truth for guest note-taking. The persisted outbox is future sync groundwork only; no sync worker exists, and queued changes are not cloud backups. Authentication/account switching, cloud synchronization, and cloud conflict resolution are not implemented. SQLite encryption is not enabled or claimed.

## Latest verification — 2026-12-23

All commands below were run by the user from `frontend/`:

| Check                      | Result                  |
| -------------------------- | ----------------------- |
| `npm ci`                   | Completed               |
| `npm test`                 | 47 passed, 0 failed     |
| `npm run test:coverage`    | 47 passed               |
| Line coverage              | 99.62%                  |
| Branch coverage            | 93.29%                  |
| Function coverage          | 100%                    |
| `npx expo-doctor`          | 20/20 checks passed     |
| `npx expo install --check` | Dependencies up to date |

### Coverage details

| Module                           |    Line |  Branch | Functions |
| -------------------------------- | ------: | ------: | --------: |
| `migrations.js`                  | 100.00% | 100.00% |   100.00% |
| `checklistDatabaseOperations.js` | 100.00% |  75.86% |   100.00% |
| `checklistOperations.js`         | 100.00% | 100.00% |   100.00% |
| `dateFormatting.js`              | 100.00% | 100.00% |   100.00% |
| `noteLockOperations.js`          | 100.00% | 100.00% |   100.00% |
| `noteOperations.js`              | 100.00% | 100.00% |   100.00% |
| `noteSorting.js`                 | 100.00% |  84.21% |   100.00% |
| `noteValidation.js`              |  95.56% |  96.00% |   100.00% |

### Remaining verification and security review

- `npm ci` reported 13 npm audit vulnerabilities (2 moderate, 11 high). Inspect with `npm audit` and assess direct/transitive dependencies before changing versions. Do not use `npm audit fix --force` without a compatibility review.
- Production export/build was not run in the latest verification session.
- iOS build and runtime verification are not confirmed.
- No GitHub Actions workflow runs were found for this branch.

## Cleanup phase tracking

- [x] Phase 1 — baseline repository audit.
- [x] Phase 2 — confirmed logic fixes.
- [x] Phase 3 — screen code cleanup.
- [x] Phase 4 — editor/repository reliability work and focused tests (implementation complete; runtime/build limits remain listed above).
- [x] Phase 5 — formatting review and test coverage improvements.
- [x] Phase 6 — final repository review and user-run test/toolchain verification.
- [x] Phase 7 — documentation reconciliation.

## Workflow

Continue work on the current task branch. Preserve existing UI and feature behavior during cleanup. Do not merge to `main` without explicit user approval.
