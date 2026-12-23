export function normalizeOptionalTitle(title) {
  if (title === undefined || title === null) return null;
  if (typeof title !== "string")
    throw new TypeError("Note title must be a string or null.");
  const value = title.trim();
  return value.length ? value : null;
}

export function validateTextBody(body) {
  if (typeof body !== "string")
    throw new TypeError("Note body must be a string.");
  return body;
}

export function validateChecklistItemContent(content) {
  if (typeof content !== "string" || content.trim().length === 0) {
    throw new Error("Checklist item content cannot be empty.");
  }
  return content;
}

export function validateChecklistOrder(currentIds, nextIds) {
  if (!Array.isArray(currentIds) || !Array.isArray(nextIds)) {
    throw new TypeError("Checklist item order must be an array.");
  }
  const current = new Set(currentIds);
  const next = new Set(nextIds);
  if (
    current.size !== currentIds.length ||
    next.size !== nextIds.length ||
    current.size !== next.size ||
    [...current].some((id) => !next.has(id))
  )
    throw new Error(
      "Reordered items must contain every active item exactly once.",
    );
  return nextIds;
}

export function getNoteSortClause(sortBy = "recent") {
  const clauses = {
    recent: "updated_at DESC, created_at DESC, id ASC",
    created: "created_at DESC, updated_at DESC, id ASC",
    oldestModified: "updated_at ASC, created_at ASC, id ASC",
    oldestCreated: "created_at ASC, updated_at ASC, id ASC",
    alphabetical:
      "CASE WHEN title IS NULL OR TRIM(title) = '' THEN 1 ELSE 0 END ASC, COALESCE(NULLIF(TRIM(title), ''), '') COLLATE NOCASE ASC, updated_at DESC, created_at DESC, id ASC",
  };
  if (!Object.hasOwn(clauses, sortBy))
    throw new Error("Unsupported note sorting option.");
  return clauses[sortBy];
}
