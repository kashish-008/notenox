# Notenox — Project Decisions

**Date:** 2026-12-04

| Topic | Decision |
|---|---|
| Platforms | Android and iOS |
| Primary test environment | User's physical Android device |
| App identifier | `com.kashishnox.notenox` |
| Workflow | Expo development build |
| Language | JavaScript |
| Note colors | 8 colors, adapted to Light/Dark themes |
| Sorting | Recently edited, created date, alphabetical |
| Trash | Retain until manually permanently deleted |
| Checklist order | Drag-and-drop |
| Authentication | Native Google Sign-In with Supabase Auth |
| Guest migration | Merge by stable IDs; preserve conflicts |
| Conflict behavior | Preserve both versions for user review |
| Export | Restorable JSON and readable TXT |
| UI | Practical notes UI with selective Liquid Glass-inspired elements |
| Backend | Supabase; no separate Express server initially |

## Verification required before dependent implementation

- Verify package compatibility with the selected Expo SDK.
- Verify native Google Sign-In package/config plugin compatibility.
- Verify Supabase Auth session persistence with SecureStore on Android and iOS.
- Finalize SQLite schema, migrations, sync operations, revision protocol, and tombstone lifecycle.
- Verify iOS builds separately; only Android hardware is currently available for testing.

## Excluded from v1

Biometric app lock, attachments, reminders, collaboration, subscriptions, and social features.
