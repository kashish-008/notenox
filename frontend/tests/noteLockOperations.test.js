import assert from "node:assert/strict";
import test from "node:test";
import { createNoteLockRepository } from "../src/features/notes/noteLockOperations.js";

function createSecureStore() {
  const values = new Map();
  return {
    values,
    async getItemAsync(key) {
      return values.has(key) ? values.get(key) : null;
    },
    async setItemAsync(key, value) {
      values.set(key, value);
    },
    async deleteItemAsync(key) {
      values.delete(key);
    },
  };
}

test("PIN configuration, validation, and verification use secure storage", async () => {
  const secureStore = createSecureStore();
  const repository = createNoteLockRepository(secureStore);

  assert.equal(await repository.isNoteLockPinConfigured(), false);
  await assert.rejects(repository.setNoteLockPin("123"), /4 to 8 digits/);
  await assert.rejects(repository.setNoteLockPin("123456789"), /4 to 8 digits/);

  await repository.setNoteLockPin("123456");
  assert.equal(await repository.isNoteLockPinConfigured(), true);
  assert.equal(await repository.verifyNoteLockPin("123456"), true);
  assert.equal(await repository.verifyNoteLockPin("654321"), false);
});

test("locking and unlocking persist state and update the active session", async () => {
  const repository = createNoteLockRepository(createSecureStore());

  assert.equal(await repository.isNoteLocked("note-1"), false);
  await repository.lockNote("note-1");
  assert.equal(await repository.isNoteLocked("note-1"), true);
  assert.equal(repository.isNoteUnlockedInSession("note-1"), true);

  await repository.unlockNote("note-1");
  assert.equal(await repository.isNoteLocked("note-1"), false);
  assert.equal(repository.isNoteUnlockedInSession("note-1"), true);
});

test("session access can be granted and cleared per note or globally", () => {
  const repository = createNoteLockRepository(createSecureStore());

  repository.markNoteUnlocked("note-1");
  repository.markNoteUnlocked("note-2");
  assert.equal(repository.isNoteUnlockedInSession("note-1"), true);
  assert.equal(repository.isNoteUnlockedInSession("note-2"), true);

  repository.clearNoteUnlockFor("note-1");
  assert.equal(repository.isNoteUnlockedInSession("note-1"), false);
  assert.equal(repository.isNoteUnlockedInSession("note-2"), true);

  repository.clearNoteUnlockSession();
  assert.equal(repository.isNoteUnlockedInSession("note-2"), false);
});

test("repository rejects an incompatible secure store", () => {
  assert.throws(() => createNoteLockRepository({}), /compatible secure store/);
});
