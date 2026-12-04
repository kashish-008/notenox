# Frontend

The mobile client uses React Native, Expo, and Expo Router.

## Development

Use Node.js 22.13 or newer with the Expo SDK 58 toolchain.

From this directory:

```bash
npm install
npx expo install --check
npm test
npx expo start
```

Build an Expo development client for the physical Android device after installing native dependencies. Expo Go is not the target workflow for the complete app.

## Current implementation

- SQLite initialization and schema migrations.
- Note and checklist repositories with transactional local writes.
- A durable local sync outbox; no cloud worker yet.
- Unit and SQLite schema tests.

The notes screen remains a placeholder. The editor, search UI, Trash UI, authentication, cloud synchronization, and backup/export flows are not implemented.
