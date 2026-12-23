# Frontend

The mobile client uses React Native, Expo SDK 58, JavaScript, and Expo Router. SQLite provides offline-first local persistence.

## Requirements

- Node.js 22.13 or newer.
- npm.

## Development

From this directory:

```bash
npm ci
npx expo install --check
npm test
npm run test:coverage
npx expo start
```

Use an Expo development build for physical-device testing after installing native dependencies. Expo Go is not the target workflow for the complete app.

## Current implementation

- SQLite initialization, versioned migrations, WAL mode, and foreign-key enforcement.
- Note and checklist repositories with serialized access and transactional local writes.
- Durable note-level sync outbox snapshots, including checklist state.
- Notes list, editor, autosave queue, checklist interactions, Archive, Trash/restore, note completion, and settings screens.
- Local note-lock operations backed by SecureStore.
- Unit tests and SQLite integration tests.

The outbox is not cloud synchronization: no sync worker, account authentication, or cloud backup is implemented. Search across all notes and backup/export flows remain pending. Verify the current product status in [../docs/DEVELOPMENT_STATUS.md](../docs/DEVELOPMENT_STATUS.md).

## Latest verified checks

User-run on 2026-12-23:

- `npm test`: 47 passed, 0 failed.
- `npm run test:coverage`: 99.62% line, 93.29% branch, 100% function coverage.
- `npx expo-doctor`: 20/20 checks passed.
- `npx expo install --check`: dependencies up to date.

`npm ci` reported 13 audit vulnerabilities (2 moderate, 11 high). Run `npm audit` to inspect the dependency paths; do not apply force fixes without reviewing breaking changes. Production export/build and iOS verification remain unconfirmed.
