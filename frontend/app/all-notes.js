import { useCallback, useRef, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Share, StatusBar, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Archive, Check, Lock, MoreVertical, Palette, Send, Trash2 } from "lucide-react-native";
import { archiveNote, deleteNote, getNoteById, listAllNotes, unarchiveNote, updateNote, setNotesCompletion } from "../src/features/notes/noteRepository.js";
import { PageHeader } from "../src/components/navigation/PageHeader.js";
import { NotesHeader } from "../src/components/navigation/NotesNavigation.js";
import { GlassBottomBar } from "../src/components/navigation/NotesNavigation.js";
import { useAppTheme } from "../src/theme/ThemeProvider.js";
import { NOTE_COLORS, getNoteColors } from "../src/theme/tokens.js";
import { isNoteLocked } from "../src/features/notes/noteLockRepository.js";
import ConfirmDialog from "../src/components/ui/ConfirmDialog.js";

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const sameDay = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
  if (sameDay) return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (date.getFullYear() === now.getFullYear()) return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export default function AllNotesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const [notes, setNotes] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [colorPickerVisible, setColorPickerVisible] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const longPressTriggered = useRef(false);
  const notesLoadRequest = useRef(0);
  const isScreenFocused = useRef(false);
  const selectionMode = selectedIds.length > 0;
  const selectedNote = notes.find(note => note.id === selectedIds[0]);

  const refresh = useCallback(async () => {
    const requestId = ++notesLoadRequest.current;
    try {
      const items = await listAllNotes();
      if (!isScreenFocused.current || requestId !== notesLoadRequest.current) return;
      setNotes(items);
      setSelectedIds(current => current.filter(id => items.some(note => note.id === id)));
    } catch {
      if (isScreenFocused.current && requestId === notesLoadRequest.current) {
        Alert.alert("Couldn't load notes", "All notes could not be loaded from this device.");
      }
    }
  }, []);

  useFocusEffect(useCallback(() => {
    isScreenFocused.current = true;
    refresh();
    return () => {
      isScreenFocused.current = false;
      notesLoadRequest.current += 1;
    };
  }, [refresh]));
  const clearSelection = useCallback(() => setSelectedIds([]), []);
  const toggleSelection = useCallback(id => setSelectedIds(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]), []);
  const selectAll = useCallback(() => setSelectedIds(notes.map(note => note.id)), [notes]);

  const selectedNotes = notes.filter(note => selectedIds.includes(note.id));
  const handleAction = useCallback(async action => {
    if (!selectedIds.length) return;
    try {
      if (action === "check") {
        const shouldComplete = !selectedNotes.every(note => note.isCompleted);
        await setNotesCompletion(selectedNotes.map(note => note.id), shouldComplete);
        clearSelection();
        await refresh();
      } else if (action === "archive") {
        for (const note of selectedNotes) {
          if (note.archivedAt) await unarchiveNote(note.id);
          else await archiveNote(note.id);
        }
        clearSelection();
        await refresh();
      } else if (action === "delete") {
        setConfirmDialog({
          title: "Delete selected notes?",
          message: "Move these notes to Trash? You can restore them later.",
          confirmLabel: "Move to Trash",
          destructive: true,
          onConfirm: async () => {
            setConfirmDialog(null);
            try {
              for (const note of selectedNotes) await deleteNote(note.id);
              clearSelection();
              await refresh();
            } catch {
              Alert.alert("Couldn't delete notes", "Some selected notes could not be moved to Trash.");
              await refresh();
            }
          },
        });
      } else if (action === "color") {
        setColorPickerVisible(true);
      } else if (action === "send" || action === "lock") {
        if (selectedIds.length !== 1 || !selectedNote) return;
        const id = selectedNote.id;
        if (action === "send") {
          const note = await getNoteById(id);
          if (!note) throw new Error("Note unavailable");
          const checklistText = (note.checklistItems || []).map(item => `${item.isCompleted ? "☑" : "☐"} ${item.content}`).join("\n");
          const text = [note.title, note.body || checklistText].filter(Boolean).join("\n\n");
          await Share.share({ title: note.title || "Notenox note", message: text || " " });
        } else {
          router.push({ pathname: "/note-lock/[id]", params: { id, action: await isNoteLocked(id) ? "unlock" : "lock", returnTo: "/all-notes" } });
        }
      }
    } catch {
      Alert.alert("Couldn't complete action", "The selected notes could not be updated. Please try again.");
      await refresh();
    }
  }, [clearSelection, refresh, router, selectedIds, selectedNote, selectedNotes]);

  const applyNoteColor = useCallback(async colorId => {
    try {
      for (const note of selectedNotes) await updateNote(note.id, { color: colorId });
      setColorPickerVisible(false);
      clearSelection();
      await refresh();
    } catch {
      Alert.alert("Couldn't update color", "The selected notes could not be recolored. Please try again.");
    }
  }, [clearSelection, refresh, selectedNotes]);

  const actions = [
    { id: "archive", label: selectedNotes.length && selectedNotes.every(note => note.archivedAt) ? "Unarchive" : "Archive", Icon: Archive },
    { id: "delete", label: "Delete", Icon: Trash2, destructive: true },
    { id: "color", label: "Color", Icon: Palette },
    { id: "check", label: "Check", Icon: Check },
    { id: "more", label: "More", Icon: MoreVertical, isMore: true, disabled: selectedIds.length !== 1 }
  ];
  const moreActions = [
    { id: "send", label: "Send", Icon: Send },
    { id: "lock", label: "Lock", Icon: Lock }
  ];

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={theme.mode === "dark" ? "light-content" : "dark-content"} backgroundColor={theme.header} />
      {!selectionMode ? <PageHeader title="All Notes" theme={theme} onBack={() => router.back()} topInset={insets.top} /> : null}
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 64, paddingHorizontal: 8, paddingBottom: Math.max(insets.bottom, 12) + (selectionMode ? 112 : 24) }} showsVerticalScrollIndicator={false}>
        {notes.length ? (
          <View style={styles.noteList}>
            {notes.map(note => {
              const colors = getNoteColors(note.color, theme.mode);
              const selected = selectedIds.includes(note.id);
              const archived = Boolean(note.archivedAt);
              return (
                <Pressable key={note.id} accessibilityRole="button" accessibilityLabel={note.title || "Untitled note"} accessibilityState={{ selected }} delayLongPress={450}
                  onPressIn={() => { longPressTriggered.current = false; }}
                  onLongPress={() => { longPressTriggered.current = true; if (!selected) setSelectedIds(current => [...current, note.id]); }}
                  onPress={() => {
                    if (longPressTriggered.current) { longPressTriggered.current = false; return; }
                    if (selectionMode) toggleSelection(note.id);
                    else router.push({ pathname: "/note/[id]", params: { id: note.id, returnTo: "/all-notes" } });
                  }}
                  style={({ pressed }) => [styles.noteRow, { backgroundColor: colors.surface, borderColor: selected ? theme.accent : "rgba(70,70,60,0.08)", opacity: pressed ? 0.78 : 1 }]}>
                  <View style={[styles.colorStrip, { backgroundColor: colors.accent }]} />
                  <View style={styles.noteRowContent}>
                    {archived ? <Archive size={16} color={theme.secondaryText} strokeWidth={1.8} /> : null}
                    <Text numberOfLines={1} style={[styles.noteTitle, { color: theme.text, textDecorationLine: note.isCompleted ? "line-through" : "none", opacity: note.isCompleted ? 0.55 : 1 }]}>{note.title || "Untitled note"}</Text>
                  </View>
                  {selectionMode ? (
                    <View style={[styles.checkbox, { backgroundColor: selected ? theme.accent : "transparent", borderColor: selected ? theme.accent : theme.secondaryText }]}>
                      {selected ? <Check size={13} color="#FFFFFF" strokeWidth={3} /> : null}
                    </View>
                  ) : <Text style={[styles.noteDate, { color: theme.secondaryText }]}>{formatDate(note.updatedAt)}</Text>}
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={styles.empty}>
            <Archive size={28} color={theme.secondaryText} strokeWidth={1.6} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No notes yet</Text>
            <Text style={[styles.emptyText, { color: theme.secondaryText }]}>All your active and archived notes will appear here.</Text>
          </View>
        )}
      </ScrollView>
      {selectionMode ? (
        <NotesHeader topInset={insets.top} theme={theme} selectionMode
          selectedCount={selectedIds.length} totalCount={notes.length}
          onExitSelection={clearSelection} onToggleAll={selectAll} />
      ) : null}
      {selectionMode ? (
        <GlassBottomBar activeTab="notes" onTabChange={() => {}} onCreateNote={() => {}} bottomInset={insets.bottom} theme={theme}
        selectionMode={selectionMode} selectedCount={selectedIds.length} onSelectionAction={handleAction}
        selectionActions={actions} selectionMoreActions={moreActions} />
      ) : null}
      <Modal visible={colorPickerVisible} transparent animationType="fade" onRequestClose={() => setColorPickerVisible(false)}>
        <View style={styles.colorModalBackdrop}>
          <Pressable onPress={() => setColorPickerVisible(false)} style={StyleSheet.absoluteFill} />
          <View style={[styles.colorModal, { backgroundColor: theme.surface, borderColor: theme.glassBorder }]}>
            <View style={styles.colorModalHeader}>
              <View>
                <Text style={[styles.colorModalTitle, { color: theme.text }]}>Note color</Text>
                <Text style={[styles.colorModalDescription, { color: theme.secondaryText }]}>Apply to {selectedIds.length} {selectedIds.length === 1 ? "note" : "notes"}</Text>
              </View>
              <Pressable onPress={() => setColorPickerVisible(false)}><Text style={[styles.colorModalCloseText, { color: theme.secondaryText }]}>×</Text></Pressable>
            </View>
            <View style={styles.colorOptions}>
              {NOTE_COLORS.map(color => {
                const colors = getNoteColors(color.id, theme.mode);
                return (
                  <Pressable key={color.id} onPress={() => applyNoteColor(color.id)} style={[styles.colorOption, { backgroundColor: colors.surface, borderColor: colors.accent }]}>
                    <View style={[styles.colorOptionSwatch, { backgroundColor: colors.accent }]} />
                    <Text style={[styles.colorOptionLabel, { color: theme.text }]}>{color.id.charAt(0).toUpperCase() + color.id.slice(1)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
      <ConfirmDialog
        visible={Boolean(confirmDialog)}
        title={confirmDialog?.title}
        message={confirmDialog?.message}
        confirmLabel={confirmDialog?.confirmLabel}
        destructive={confirmDialog?.destructive}
        theme={theme}
        onCancel={() => setConfirmDialog(null)}
        onConfirm={confirmDialog?.onConfirm}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  noteList: { paddingTop: 0, marginHorizontal: -4 },
  noteRow: { minHeight: 64, marginBottom: 4, borderRadius: 2, overflow: "hidden", flexDirection: "row", alignItems: "stretch", borderWidth: 1.5 },
  colorStrip: { width: 4, flexShrink: 0 },
  noteRowContent: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, paddingVertical: 12 },
  noteTitle: { flex: 1, minWidth: 0, fontSize: 20, fontWeight: "500", letterSpacing: -0.2 },
  noteDate: { fontSize: 14, flexShrink: 0, alignSelf: "center", paddingRight: 14, paddingLeft: 6 },
  checkbox: { width: 21, height: 21, borderRadius: 11, borderWidth: 1.4, alignSelf: "center", alignItems: "center", justifyContent: "center", marginRight: 13 },
  empty: { minHeight: 320, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  emptyTitle: { marginTop: 14, fontSize: 17, fontWeight: "600" },
  emptyText: { marginTop: 7, fontSize: 13, lineHeight: 19, textAlign: "center" },
  colorModalBackdrop: { flex: 1, backgroundColor: "rgba(15,16,13,0.34)", justifyContent: "flex-end", padding: 14 },
  colorModal: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 20, paddingBottom: 24 },
  colorModalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  colorModalTitle: { fontSize: 18, fontWeight: "700" },
  colorModalDescription: { marginTop: 4, fontSize: 12 },
  colorModalCloseText: { fontSize: 24, lineHeight: 27, fontWeight: "300" },
  colorOptions: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  colorOption: { width: "48%", minHeight: 54, borderRadius: 14, borderWidth: 1, flexDirection: "row", alignItems: "center", paddingHorizontal: 12, gap: 10 },
  colorOptionSwatch: { width: 16, height: 16, borderRadius: 8 },
  colorOptionLabel: { fontSize: 13, fontWeight: "600" }
});