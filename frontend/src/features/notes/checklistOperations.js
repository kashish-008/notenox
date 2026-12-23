export function assertChecklistNoteMutable(note) {
  if (!note || note.is_completed || note.isCompleted) {
    throw new Error(
      "Completed checklist notes must be unchecked before changing their items.",
    );
  }
}
