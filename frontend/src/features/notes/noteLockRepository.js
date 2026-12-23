import * as SecureStore from "expo-secure-store";

const PIN_KEY = "notenox.note-lock.pin";
const LOCKED_NOTE_PREFIX = "notenox.locked-note.";
const unlockedIds = new Set();

export async function isNoteLocked(noteId) {
  return (await SecureStore.getItemAsync(`${LOCKED_NOTE_PREFIX}${noteId}`)) === "1";
}

export async function isNoteLockPinConfigured() {
  return Boolean(await SecureStore.getItemAsync(PIN_KEY));
}

export async function setNoteLockPin(pin) {
  if (!/^\d{4,8}$/.test(pin)) throw new Error("PIN must contain 4 to 8 digits.");
  await SecureStore.setItemAsync(PIN_KEY, pin);
}

export async function verifyNoteLockPin(pin) {
  const savedPin = await SecureStore.getItemAsync(PIN_KEY);
  return savedPin !== null && savedPin === pin;
}

export async function lockNote(noteId) {
  await SecureStore.setItemAsync(`${LOCKED_NOTE_PREFIX}${noteId}`, "1");
  unlockedIds.add(noteId);
}

export async function unlockNote(noteId) {
  await SecureStore.deleteItemAsync(`${LOCKED_NOTE_PREFIX}${noteId}`);
  unlockedIds.add(noteId);
}

export function markNoteUnlocked(noteId) {
  unlockedIds.add(noteId);
}

export function isNoteUnlockedInSession(noteId) {
  return unlockedIds.has(noteId);
}

export function clearNoteUnlockFor(noteId) {
  unlockedIds.delete(noteId);
}

export function clearNoteUnlockSession() {
  unlockedIds.clear();
}
