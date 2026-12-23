import * as SecureStore from "expo-secure-store";
import { createNoteLockRepository } from "./noteLockOperations.js";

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
  clearNoteUnlockSession,
} = noteLockRepository;
