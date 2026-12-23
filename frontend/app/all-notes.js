import { useCallback, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, Share, StatusBar, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Archive, Check, Lock, MoreVertical, Send, X } from "lucide-react-native";
import { archiveNote, getNoteById, listAllNotes, unarchiveNote, updateNote } from "../src/features/notes/noteRepository.js";
import { PageHeader } from "../src/components/navigation/PageHeader.js";
import { GlassBottomBar } from "../src/components/navigation/NotesNavigation.js";
import { useAppTheme } from "../src/theme/ThemeProvider.js";
import { getNoteColors } from "../src/theme/tokens.js";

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
  const longPressTriggered = useRef(false);
  const selectionMode = selectedIds.length > 0;
  const selectedNote = notes.find(note => note.id === selectedIds[0]);

  const refresh = useCallback(async () => {
    try {
      const items = await listAllNotes();
      setNotes(items);
      setSelectedIds(current => current.filter(id => items.some(note => note.id === id)));
    } catch {
      Alert.alert("Couldn't load notes", "All notes could not be loaded from this device.");
    }
  }, []);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const clearSelection = useCallback(() => setSelectedIds([]), []);
  const toggleSelection = useCallback(id => setSelectedIds(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]), []);
  const selectAll = useCallback(() => setSelectedIds(notes.map(note => note.id)), [notes]);

  const handleAction = useCallback(async action => {
    if (selectedIds.length !== 1 || !selectedNote) return;
    const id = selectedNote.id;
    try {
      if (action === "check") {
        await updateNote(id, { isCompleted: !selectedNote.isCompleted });
        clearSelection();
        await refresh();
      } else if (action === "archive") {
        if (selectedNote.archivedAt) await unarchiveNote(id);
        else await archiveNote(id);
        clearSelection();
        await refresh();
      } else if (action === "send") {
        const note = await getNoteById(id);
        if (!note) throw new Error("Note unavailable");
        const checklistText = (note.checklistItems || []).map(item => `${item.isCompleted ? "☑" : "☐"} ${item.content}`).join("\n");
        const text = [note.title, note.body || checklistText].filter(Boolean).join("\n\n");
        await Share.share({ title: note.title || "Notenox note", message: text || " " });
      } else if (action === "lock") {
        router.push({ pathname: "/note-lock/[id]", params: { id, returnTo: "/all-notes" } });
      }
    } catch {
      Alert.alert("Couldn't complete action", "The selected note could not be updated. Please try again.");
      await refresh();
    }
  }, [clearSelection, refresh, router, selectedIds, selectedNote]);

  const actions = [
    { id: "check", label: "Check", Icon: Check, disabled: selectedIds.length !== 1 },
    { id: "archive", label: selectedNote?.archivedAt ? "Unarchive" : "Archive", Icon: Archive, disabled: selectedIds.length !== 1 },
    { id: "more", label: "More", Icon: MoreVertical, isMore: true, disabled: selectedIds.length !== 1 }
  ];
  const moreActions = [
    { id: "send", label: "Send", Icon: Send },
    { id: "lock", label: "Lock", Icon: Lock }
  ];

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={theme.mode === "dark" ? "light-content" : "dark-content"} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 8, paddingBottom: Math.max(insets.bottom, 12) + (selectionMode ? 112 : 24) }} showsVerticalScrollIndicator={false}>
        {selectionMode ? (
          <View style={styles.selectionHeader}>
            <Pressable accessibilityRole="button" accessibilityLabel="Clear selection" onPress={clearSelection} style={styles.headerButton}><X size={22} color="#242520" strokeWidth={2} /></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Select all notes" onPress={selectAll} style={styles.countButton}><Text style={styles.countText}>{selectedIds.length}/{notes.length}</Text></Pressable>
          </View>
        ) : <PageHeader title="All Notes" theme={theme} onBack={() => router.back()} />}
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
                    else router.push({ pathname: "/note/[id]", params: { id: note.id } });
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
      <GlassBottomBar activeTab="notes" onTabChange={() => {}} onCreateNote={() => {}} bottomInset={insets.bottom} theme={theme}
        selectionMode={selectionMode} selectedCount={selectedIds.length} onSelectionAction={handleAction}
        selectionActions={actions} selectionMoreActions={moreActions} />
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
  selectionHeader: { minHeight: 54, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(30,31,26,0.08)" },
  headerButton: { width: 40, height: 44, justifyContent: "center" },
  countButton: { minWidth: 50, height: 44, justifyContent: "center" },
  countText: { color: "#242520", fontSize: 17, fontWeight: "700" },
  empty: { minHeight: 320, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  emptyTitle: { marginTop: 14, fontSize: 17, fontWeight: "600" },
  emptyText: { marginTop: 7, fontSize: 13, lineHeight: 19, textAlign: "center" }
});