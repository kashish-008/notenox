import * as SecureStore from "expo-secure-store";

const PIN_KEY = "notenox.note-lock.pin";
const LOCKED_NOTE_PREFIX = "notenox.locked-note.";

export function createNoteLockRepository(secureStore) {
  if (
    !secureStore ||
    typeof secureStore.getItemAsync !== "function" ||
    typeof secureStore.setItemAsync !== "function" ||
    typeof secureStore.deleteItemAsync !== "function"
  ) {
    throw new TypeError("A compatible secure store is required.");
  }

  const unlockedIds = new Set();

  async function isNoteLocked(noteId) {
    return (await secureStore.getItemAsync(`${LOCKED_NOTE_PREFIX}${noteId}`)) === "1";
  }

  async function isNoteLockPinConfigured() {
    return Boolean(await secureStore.getItemAsync(PIN_KEY));
  }

  async function setNoteLockPin(pin) {
    if (!/^\\d{4,8}$/.test(pin)) throw new Error("PIN must contain 4 to 8 digits.");
    await secureStore.setItemAsync(PIN_KEY, pin);
  }

  async function verifyNoteLockPin(pin) {
    const savedPin = await secureStore.getItemAsync(PIN_KEY);
    return savedPin !== null && savedPin === pin;
  }

  async function lockNote(noteId) {
    await secureStore.setItemAsync(`${LOCKED_NOTE_PREFIX}${noteId}`, "1");
    unlockedIds.add(noteId);
  }

  async function unlockNote(noteId) {
    await secureStore.deleteItemAsync(`${LOCKED_NOTE_PREFIX}${noteId}`);
    unlockedIds.add(noteId);
  }

  function markNoteUnlocked(noteId) {
    unlockedIds.add(noteId);
  }

  function isNoteUnlockedInSession(noteId) {
    return unlockedIds.has(noteId);
  }

  function clearNoteUnlockFor(noteId) {
    unlockedIds.delete(noteId);
  }

  function clearNoteUnlockSession() {
    unlockedIds.clear();
  }

  return {
    isNoteLocked,
    isNoteLockPinConfigured,
    setNoteLockPin,
    verifyNoteLockPin,
    lockNote,
    unlockNote,
    markNoteUnlocked,
    isNoteUnlockedInSession,
    clearNoteUnlockFor,
    clearNoteUnlockSession
  };
}

const noteLockRepository = createNoteLockRepository(SecureStore);

export const {
  isNoteLocked,
  isNoteLockPinConfigured,
  setNoteLockPin,
  verifyNoteLockPin,
  lockNote,
  unlockNote,
  markNoteUnlocked,
  isNoteUnlockedInSession,
  clearNoteUnlockFor,
  clearNoteUnlockSession
} = noteLockRepository;
