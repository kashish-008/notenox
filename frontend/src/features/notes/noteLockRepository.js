import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";

const LOCKED_NOTES_KEY = "notenox.locked-note-ids";
const PIN_HASH_KEY = "notenox.note-lock.pin-hash";
const unlockedIds = new Set();

async function readLockedIds() {
  const raw = await SecureStore.getItemAsync(LOCKED_NOTES_KEY);
  if (!raw) return [];
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value.filter(id => typeof id === "string") : [];
  } catch {
    return [];
  }
}

async function hashPin(pin) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, pin);
}

export async function isNoteLocked(noteId) {
  return (await readLockedIds()).includes(noteId);
}

export async function isNoteLockPinConfigured() {
  return Boolean(await SecureStore.getItemAsync(PIN_HASH_KEY));
}

export async function setNoteLockPin(pin) {
  if (!/^\d{4,8}$/.test(pin)) throw new Error("PIN must contain 4 to 8 digits.");
  await SecureStore.setItemAsync(PIN_HASH_KEY, await hashPin(pin));
}

export async function verifyNoteLockPin(pin) {
  const saved = await SecureStore.getItemAsync(PIN_HASH_KEY);
  if (!saved) return false;
  return (await hashPin(pin)) === saved;
}

export async function lockNote(noteId) {
  const ids = await readLockedIds();
  if (!ids.includes(noteId)) {
    ids.push(noteId);
    await SecureStore.setItemAsync(LOCKED_NOTES_KEY, JSON.stringify(ids));
  }
  unlockedIds.add(noteId);
}

export async function unlockNote(noteId) {
  const ids = await readLockedIds();
  await SecureStore.setItemAsync(LOCKED_NOTES_KEY, JSON.stringify(ids.filter(id => id !== noteId)));
  unlockedIds.add(noteId);
}

export function markNoteUnlocked(noteId) {
  unlockedIds.add(noteId);
}

export function isNoteUnlockedInSession(noteId) {
  return unlockedIds.has(noteId);
}

export function clearNoteUnlockSession() {
  unlockedIds.clear();
}
