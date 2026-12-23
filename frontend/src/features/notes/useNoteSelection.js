import { useCallback, useMemo } from "react";

export function useNoteSelection(notes, selectedIds, setSelectedIds) {
  const selectedNotes = useMemo(
    () => notes.filter((note) => selectedIds.includes(note.id)),
    [notes, selectedIds],
  );

  const toggleSelection = useCallback(
    (id) => {
      setSelectedIds((current) =>
        current.includes(id)
          ? current.filter((item) => item !== id)
          : [...current, id],
      );
    },
    [setSelectedIds],
  );

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
  }, [setSelectedIds]);

  const selectAll = useCallback(() => {
    setSelectedIds(notes.map((note) => note.id));
  }, [notes, setSelectedIds]);

  return {
    selectedNotes,
    selectionMode: selectedIds.length > 0,
    toggleSelection,
    clearSelection,
    selectAll,
  };
}
