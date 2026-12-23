function compareIds(a, b) {
  return String(a.id).localeCompare(String(b.id));
}

function compareDatesDescending(a, b, field) {
  const difference =
    new Date(b[field]).getTime() - new Date(a[field]).getTime();
  return Number.isNaN(difference) || difference === 0
    ? compareIds(a, b)
    : difference;
}

export function sortTrashNotes(notes, sortBy) {
  return [...notes].sort((a, b) => {
    if (sortBy === "created") {
      return compareDatesDescending(a, b, "createdAt");
    }

    if (sortBy === "alphabetical") {
      const aTitle = (a.title || "").trim();
      const bTitle = (b.title || "").trim();

      if (!aTitle && bTitle) return 1;
      if (aTitle && !bTitle) return -1;

      const titleOrder = aTitle.localeCompare(bTitle, undefined, {
        sensitivity: "base",
      });
      return titleOrder || compareIds(a, b);
    }

    return compareDatesDescending(a, b, "deletedAt");
  });
}
