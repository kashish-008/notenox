# Notenox

Notenox is an offline-first personal notes app for Android and iOS. The mobile app is built with React Native, Expo, and Expo Router, with SQLite as the local source of truth.

## Repository layout

- `frontend/` — React Native application, local database, repositories, and automated tests.
- `backend/` — reserved for Supabase migrations, policies, and justified backend functions.
- `docs/` — product, architecture, database, workflow, and development documentation.

## Current implementation

The frontend includes the notes list, text and checklist notes, editor autosave, local SQLite persistence, Archive, Trash and restore flows, note completion, local note locking, and app settings. Note and checklist mutations are persisted transactionally with local outbox snapshots.

The sync outbox is groundwork for future synchronization. **There is no cloud sync worker or account authentication implementation yet.** Guest note-taking works locally; queued changes are not cloud backups.

## Verification

Latest user-run checks on 2026-12-23:

- `npm ci` — completed.
- `npm test` — 47 tests passed.
- `npm run test:coverage` — 47 tests passed; 99.62% line, 93.29% branch, and 100% function coverage.
- `npx expo-doctor` — 20/20 checks passed.
- `npx expo install --check` — dependencies up to date.

The install reported 13 npm audit vulnerabilities (2 moderate, 11 high). Review with `npm audit` before applying dependency changes. A production export/build and iOS verification are not confirmed.

Read [docs/DEVELOPMENT_STATUS.md](docs/DEVELOPMENT_STATUS.md) before starting work.
