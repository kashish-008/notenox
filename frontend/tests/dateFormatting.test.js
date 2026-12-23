import assert from "node:assert/strict";
import test from "node:test";
import { formatNoteDate } from "../src/features/notes/dateFormatting.js";

test("formats notes updated today as a time", () => {
  const now = new Date(2026, 11, 23, 16, 30);
  const value = new Date(2026, 11, 23, 9, 5);

  assert.equal(
    formatNoteDate(value, now),
    value.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }),
  );
});

test("formats notes from this year without the year", () => {
  const now = new Date(2026, 11, 23);
  const value = new Date(2026, 4, 8);

  assert.equal(
    formatNoteDate(value, now),
    value.toLocaleDateString(undefined, { day: "numeric", month: "short" }),
  );
});

test("includes the year for older notes", () => {
  const now = new Date(2026, 11, 23);
  const value = new Date(2025, 4, 8);

  assert.equal(
    formatNoteDate(value, now),
    value.toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
  );
});

test("returns an empty label for missing or invalid dates", () => {
  assert.equal(formatNoteDate(null), "");
  assert.equal(formatNoteDate("not-a-date"), "");
});

test("can format a zero timestamp when missing values are explicitly allowed", () => {
  const now = new Date(2026, 11, 23);
  const value = new Date(0);

  assert.equal(
    formatNoteDate(0, now, { emptyWhenMissing: false }),
    value.toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
  );
});
