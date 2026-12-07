import assert from "node:assert/strict";
import test from "node:test";
import {
  getNoteSortClause,
  normalizeOptionalTitle,
  validateChecklistItemContent,
  validateChecklistOrder,
  validateTextBody
} from "../src/features/notes/noteValidation.js";

test("optional title normalizes blanks and rejects non-strings", () => {
  assert.equal(normalizeOptionalTitle(undefined), null);
  assert.equal(normalizeOptionalTitle("  "), null);
  assert.equal(normalizeOptionalTitle("  Shopping "), "Shopping");
  assert.throws(() => normalizeOptionalTitle(42), TypeError);
});

test("text body accepts an empty draft and preserves line breaks", () => {
  assert.equal(validateTextBody(""), "");
  assert.equal(validateTextBody("First\nSecond"), "First\nSecond");
  assert.throws(() => validateTextBody(null), TypeError);
});

test("checklist item content cannot be blank", () => {
  assert.equal(validateChecklistItemContent(" Buy milk "), " Buy milk ");
  assert.throws(() => validateChecklistItemContent("\n "), /cannot be empty/);
});

test("reordering must contain every active item once", () => {
  assert.deepEqual(validateChecklistOrder(["a", "b", "c"], ["c", "a", "b"]), ["c", "a", "b"]);
  assert.throws(() => validateChecklistOrder(["a", "b"], ["a", "a"]));
  assert.throws(() => validateChecklistOrder(["a", "b"], ["a"]));
  assert.throws(() => validateChecklistOrder(["a", "b"], ["a", "c"]));
});

test("sort SQL comes only from a fixed whitelist", () => {
  assert.match(getNoteSortClause("recent"), /updated_at DESC/);
  assert.match(getNoteSortClause("created"), /created_at DESC/);
  assert.match(getNoteSortClause("oldestModified"), /updated_at ASC/);
  assert.match(getNoteSortClause("oldestCreated"), /created_at ASC/);
  assert.match(getNoteSortClause("alphabetical"), /COLLATE NOCASE ASC/);
  assert.throws(() => getNoteSortClause("updated_at; DROP TABLE notes"));
});
