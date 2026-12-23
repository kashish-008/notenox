# Notenox — Project Decisions

**Last reviewed:** 2026-12-23

| Topic                    | Decision                                                                    |
| ------------------------ | --------------------------------------------------------------------------- |
| Platforms                | Android and iOS                                                             |
| Primary test environment | User's physical Android device                                              |
| App identifier           | `com.kashishnox.notenox`                                                    |
| Workflow                 | Expo development build                                                      |
| Language                 | JavaScript                                                                  |
| Note colors              | 8 colors, adapted to Light/Dark themes                                      |
| Sorting                  | Recently edited by default; creation date and alphabetical options          |
| Trash                    | Retain until manually permanently deleted                                   |
| Checklist order          | Drag-and-drop                                                               |
| Authentication           | Optional Google identity through Supabase Auth; guest use remains available |
| Guest migration          | Merge by stable IDs; preserve conflicts                                     |
| Conflict behavior        | Preserve both versions for user review                                      |
| Export                   | Restorable JSON and readable TXT (planned)                                  |
| UI                       | Practical notes UI with selective Liquid Glass-inspired elements            |
| Backend                  | Supabase; no separate Express server initially                              |

## Verification required before dependent implementation

- Verify native Google Sign-In package/config plugin compatibility.
- Verify Supabase Auth session persistence with SecureStore on Android and iOS.
- Implement and verify cloud sync, revision/conflict handling, guest migration, and tombstone lifecycle.
- Verify iOS builds separately; only Android hardware has been used for runtime verification so far.
- Run a production Android export/build before marking release packaging verified.

## Excluded from v1

Biometric app lock, attachments, reminders, collaboration, subscriptions, and social features.
