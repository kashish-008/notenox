import assert from "node:assert/strict";
import test from "node:test";
import { assertChecklistNoteMutable } from "../src/features/notes/checklistOperations.js";

test("allows checklist mutations for an active checklist note", () => {
  assert.doesNotThrow(() => assertChecklistNoteMutable({ is_completed: 0 }));
  assert.doesNotThrow(() => assertChecklistNoteMutable({ isCompleted: false }));
});

test("rejects checklist mutations for completed or missing notes", () => {
  assert.throws(
    () => assertChecklistNoteMutable({ is_completed: 1 }),
    /unchecked before changing/,
  );
  assert.throws(
    () => assertChecklistNoteMutable({ isCompleted: true }),
    /unchecked before changing/,
  );
  assert.throws(
    () => assertChecklistNoteMutable(null),
    /unchecked before changing/,
  );
});
