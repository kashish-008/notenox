# Frontend

The mobile client uses React Native, Expo, and Expo Router.

## Responsibilities

- Render notes, editor, checklist, search, Trash, and settings.
- Access application data through repositories and services.
- Remain usable without authentication or network access.
- Coordinate optional Supabase sync without blocking local writes.

## Development

Run `npm install`, then `npx expo start` from this directory. Use a development build on the physical Android device once native modules are configured. Native dependency versions must be aligned with the selected Expo SDK using `npx expo install`.

## Current state

Only a minimal navigation shell and placeholder notes screen exist. Persistence, CRUD, auth, sync, backup, and finished UI are not implemented.
