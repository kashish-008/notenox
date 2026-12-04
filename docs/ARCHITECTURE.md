# Notenox — Technical Architecture

**Status:** Architecture direction agreed; implementation details require verification.

## Boundaries

- `frontend/`: Expo React Native application.
- `backend/`: Supabase migrations, policies, and justified backend functions.
- `docs/`: product and engineering documentation.

A standalone Express/Node API is not part of the initial design. Do not add one without a concrete requirement.

## Technology direction

React Native, Expo, JavaScript, Expo Router, Hermes, `expo-sqlite`, Supabase PostgreSQL/Auth, Google identity provider, `expo-secure-store`, EAS Build, and Lucide React Native. Use Expo-compatible versions and `npx expo install` for native modules.

## Layers

1. **Presentation:** notes, editor, checklist, search, Trash, settings, account screens.
2. **Application:** domain operations for notes, checklists, search, sorting, account lifecycle, backup, and sync coordination.
3. **Local data:** SQLite is the primary working data store for notes, checklist items, pending sync operations, metadata, and local settings.
4. **Cloud:** Supabase authentication, PostgreSQL, and RLS. Cloud availability is optional for core note-taking.

## Data flow

A local note write and its pending sync operation must commit in one SQLite transaction. UI reads local data and does not wait for network. Sync uploads pending changes when authenticated connectivity exists. Downloaded cloud changes must not overwrite pending local edits. Advance a download cursor only after local application succeeds.

## Reliability requirements

Stable UUIDs, idempotent operations, revision-based conflict detection, preservation of conflicting versions for user review, tombstones for synchronized deletions, account-scoped local data, strict cloud ownership, safe guest migration, and retryable sync. Never interpret an empty local database as permission to delete cloud data.

## Authentication storage

Use Supabase Auth with Google identity and secure session persistence. Before implementation, verify a supported storage adapter for actual Supabase session payloads on both platforms. Do not silently substitute unencrypted storage.

## Platform verification

Android physical-device testing is the available primary path. Keep iOS configured, but do not mark iOS verified until an actual iOS build and device/simulator test is completed.
