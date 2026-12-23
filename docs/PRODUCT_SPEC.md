# Notenox — Product Specification

**Status:** Approved baseline  
**Platforms:** Android and iOS

## Purpose

Notenox is a lightweight, reliable personal notes app. Users can create and manage notes without registering. Connecting a Google account is optional and is intended to enable cloud synchronization and restore across devices; account and cloud flows are not implemented yet.

## Version 1 scope

- Guest mode; no mandatory registration.
- Notes list as the initial screen.
- Optional title and required plain-text body; preserve line breaks.
- Automatic local saving.
- Text notes and checklist notes.
- Checklist item create, edit, complete, reorder, and delete.
- Eight theme-aware note colors.
- Recently edited first by default; sort by creation date or alphabetically.
- Search titles, bodies, and checklist items (planned).
- Recoverable Trash; keep items until manually permanently deleted.
- Archive, separate from Trash.
- Light, Dark, and System appearance.
- Optional Google account connection and cloud sync/restore (planned).
- Restorable JSON backup and readable TXT export (planned).
- Settings for appearance, account, sync status, backup/export, and app info.

## Account behavior

Guest mode provides local note functionality without account or network. Google identity is intended for optional authentication and synchronization; Gmail message access is not needed. Connecting an account must safely merge guest notes with cloud data. Signing out must not silently delete local notes. Switching accounts must preserve account isolation. These account flows remain future implementation work.

## Reliability

- Local writes never wait for cloud requests.
- Network failures never block note creation or editing.
- Conflicting edits never silently overwrite content.
- Trash remains recoverable until explicitly purged.
- Pending changes survive retries and app restarts.
- An empty local database must never accidentally erase cloud data.

## Design direction

A practical, readable notes interface with selective Liquid Glass-inspired treatments for suitable navigation and controls. Avoid indiscriminate blur and transparency. Keep Android and iOS behavior platform-appropriate.

## Excluded from v1

Biometric app lock, image/file attachments, reminders, collaboration, public note links, subscriptions, and social features.

## Performance

Approximately 5 MB download size is an aspiration, not a guarantee. Measure release artifacts. Prioritize startup speed, immediate local persistence, smooth scrolling, and low memory use.
