import { useCallback, useMemo, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowDownAZ, CalendarClock, Check, MoreVertical, RotateCcw, Trash2 } from "lucide-react-native";
import { getNoteColors } from "../src/theme/tokens.js";
import { listTrash, restoreNote, permanentlyDeleteNote } from "../src/features/notes/noteRepository.js";
import { PageHeader } from "../src/components/navigation/PageHeader.js";
import { NotesHeader, GlassBottomBar } from "../src/components/navigation/NotesNavigation.js";
import { useAppTheme } from "../src/theme/ThemeProvider.js";
import ConfirmDialog from "../src/components/ui/ConfirmDialog.js";

const SORT_OPTIONS = [
  { id: "deleted", label: "Deleted time", Icon: Trash2 },
  { id: "created", label: "Created time", Icon: CalendarClock },
  { id: "alphabetical", label: "A–Z", Icon: ArrowDownAZ }
];

export function formatTrashNoteDate(value, now = new Date()) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) {
    return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  }
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function sortTrashNotes(notes, sortBy) {
  return [...notes].sort((a, b) => {
    if (sortBy === "created") {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (sortBy === "alphabetical") {
      const aTitle = (a.title || "").trim();
      const bTitle = (b.title || "").trim();
      if (!aTitle && bTitle) return 1;
      if (aTitle && !bTitle) return -1;
      return aTitle.localeCompare(bTitle, undefined, { sensitivity: "base" });
    }
    return new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime();
  });
}

export default function TrashScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const [notes, setNotes] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [sortBy, setSortBy] = useState("deleted");
  const [menuVisible, setMenuVisible] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const longPressTriggered = useRef(false);
  const notesLoadRequest = useRef(0);
  const selectionMode = selectedIds.length > 0;

  const sortedNotes = useMemo(() => sortTrashNotes(notes, sortBy), [notes, sortBy]);
  const selectedNotes = sortedNotes.filter(note => selectedIds.includes(note.id));

  const refresh = useCallback(async (isActive = () => true) => {
    const requestId = ++notesLoadRequest.current;
    try {
      const items = await listTrash();
      if (!isActive() || requestId !== notesLoadRequest.current) return;
      setNotes(items);
      setSelectedIds(current => current.filter(id => items.some(note => note.id === id)));
    } catch {
      if (isActive() && requestId === notesLoadRequest.current) {
        Alert.alert("Couldn't load Trash", "Deleted notes could not be loaded from this device.");
      }
    }
  }, []);

  useFocusEffect(useCallback(() => {
    let active = true;
    refresh(() => active);
    return () => {
      active = false;
    };
  }, [refresh]));

  const clearSelection = useCallback(() => setSelectedIds([]), []);
  const toggleSelection = useCallback(id => {
    setSelectedIds(current => current.includes(id)
      ? current.filter(item => item !== id)
      : [...current, id]);
  }, []);
  const selectAll = useCallback(() => setSelectedIds(sortedNotes.map(note => note.id)), [sortedNotes]);

  const handleRestore = useCallback(async ids => {
    try {
      for (const id of ids) await restoreNote(id);
      clearSelection();
      await refresh();
    } catch {
      Alert.alert("Couldn't restore notes", "Some selected notes could not be restored. Please try again.");
      await refresh();
    }
  }, [clearSelection, refresh]);

  const handlePermanentDelete = useCallback(ids => {
    setConfirmDialog({
      title: ids.length === 1 ? "Delete permanently?" : "Delete notes permanently?",
      message: "This action cannot be undone.",
      confirmLabel: "Delete permanently",
      destructive: true,
      onConfirm: async () => {
        setConfirmDialog(null);
        try {
          for (const id of ids) await permanentlyDeleteNote(id);
          clearSelection();
          await refresh();
        } catch {
          Alert.alert("Couldn't delete notes", "Some selected notes could not be permanently deleted. Please try again.");
          await refresh();
        }
      },
    });
  }, [clearSelection, refresh]);

  const handleClearTrash = useCallback(() => {
    setMenuVisible(false);
    if (!notes.length) return;
    setConfirmDialog({
      title: "Clear Trash?",
      message: "All notes in Trash will be permanently deleted. This action cannot be undone.",
      confirmLabel: "Clear Trash",
      destructive: true,
      onConfirm: async () => {
        setConfirmDialog(null);
        try {
          for (const note of notes) await permanentlyDeleteNote(note.id);
          clearSelection();
          await refresh();
        } catch {
          Alert.alert("Couldn't clear Trash", "Some notes could not be permanently deleted. Please try again.");
          await refresh();
        }
      },
    });
  }, [clearSelection, notes, refresh]);

  const handleSelectionAction = useCallback(action => {
    if (action === "restore") {
      setConfirmDialog({
        title: selectedIds.length === 1 ? "Restore note?" : "Restore notes?",
        message: selectedIds.length === 1
          ? "This note will be moved back to your notes."
          : "The selected notes will be moved back to your notes.",
        confirmLabel: "Restore",
        onConfirm: async () => {
          setConfirmDialog(null);
          await handleRestore(selectedIds);
        },
      });
    }
    if (action === "permanentDelete") handlePermanentDelete(selectedIds);
  }, [handlePermanentDelete, handleRestore, selectedIds]);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={theme.mode === "dark" ? "light-content" : "dark-content"} backgroundColor={theme.header} />
      {!selectionMode ? (
          <PageHeader
            title="Trash"
            theme={theme}
            onBack={() => router.back()}
            topInset={insets.top}
            right={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Trash options"
                accessibilityState={{ expanded: menuVisible }}
                hitSlop={10}
                onPress={() => setMenuVisible(value => !value)}
                style={({ pressed }) => [styles.menuButton, { opacity: pressed ? 0.55 : 1 }]}
              >
                <MoreVertical size={21} color={theme.icon} strokeWidth={1.9} />
              </Pressable>
            }
          />
        ) : null}
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 64,
          paddingHorizontal: 8,
          paddingBottom: Math.max(insets.bottom, 12) + (selectionMode ? 112 : 24)
        }}
        showsVerticalScrollIndicator={false}
      >


        {sortedNotes.length ? (
          <View style={styles.noteList}>
            {sortedNotes.map(note => {
              const colors = getNoteColors(note.color, theme.mode);
              const selected = selectedIds.includes(note.id);
              return (
                <Pressable
                  key={note.id}
                  accessibilityRole="button"
                  accessibilityLabel={note.title || "Untitled note"}
                  accessibilityState={{ selected }}
                  delayLongPress={450}
                  onPressIn={() => { longPressTriggered.current = false; }}
                  onLongPress={() => {
                    longPressTriggered.current = true;
                    if (!selected) setSelectedIds(current => [...current, note.id]);
                  }}
                  onPress={() => {
                    if (longPressTriggered.current) {
                      longPressTriggered.current = false;
                      return;
                    }
                    if (selectionMode) toggleSelection(note.id);
                  }}
                  style={({ pressed }) => [
                    styles.noteRow,
                    {
                      backgroundColor: colors.surface,
                      borderColor: selected ? theme.accent : "rgba(70,70,60,0.08)",
                      opacity: pressed ? 0.78 : 1
                    }
                  ]}
                >
                  <View style={[styles.colorStrip, { backgroundColor: colors.accent }]} />
                  <View style={styles.noteCopy}>
                    <Trash2 size={16} color={theme.secondaryText} strokeWidth={1.8} />
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.noteTitle,
                        {
                          color: theme.text,
                          textDecorationLine: note.isCompleted ? "line-through" : "none",
                          opacity: note.isCompleted ? 0.55 : 1
                        }
                      ]}
                    >
                      {note.title || "Untitled note"}
                    </Text>
                  </View>
                  {selectionMode ? (
                    <View style={[
                      styles.checkbox,
                      {
                        backgroundColor: selected ? theme.accent : "transparent",
                        borderColor: selected ? theme.accent : theme.secondaryText
                      }
                    ]}>
                      {selected ? <Check size={13} color="#FFFFFF" strokeWidth={3} /> : null}
                    </View>
                  ) : (
                    <Text style={[styles.noteDate, { color: theme.secondaryText }]}>
                      {formatTrashNoteDate(note.deletedAt)}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={styles.empty}>
            <Trash2 size={27} color={theme.secondaryText} strokeWidth={1.6} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>Trash is empty</Text>
            <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
              Notes you delete will appear here until you permanently remove them.
            </Text>
          </View>
        )}
      </ScrollView>

      {selectionMode ? (
        <NotesHeader
          topInset={insets.top}
          theme={theme}
          selectionMode
          selectedCount={selectedIds.length}
          totalCount={sortedNotes.length}
          onExitSelection={clearSelection}
          onToggleAll={selectAll}
        />
      ) : null}

      {selectionMode ? (
        <GlassBottomBar
          activeTab="notes"
          onTabChange={() => {}}
          onCreateNote={() => {}}
          bottomInset={insets.bottom}
          theme={theme}
          selectionMode
          selectedCount={selectedIds.length}
          onSelectionAction={handleSelectionAction}
          selectionActions={[
            { id: "restore", label: "Restore", Icon: RotateCcw },
            { id: "permanentDelete", label: "Permanently delete", Icon: Trash2, destructive: true }
          ]}
          selectionMoreActions={[]}
        />
      ) : null}

      {menuVisible && !selectionMode ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <Pressable accessibilityLabel="Close Trash menu" onPress={() => setMenuVisible(false)} style={StyleSheet.absoluteFill} />
          <View style={[styles.menu, { top: insets.top + 62, backgroundColor: theme.surface, borderColor: theme.glassBorder }]}>
            <Text style={[styles.menuHeading, { color: theme.secondaryText }]}>Sort by</Text>
            {SORT_OPTIONS.map(({ id, label, Icon }) => (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityState={{ selected: sortBy === id }}
                onPress={() => { setSortBy(id); setMenuVisible(false); }}
                style={({ pressed }) => [styles.menuItem, { backgroundColor: pressed ? theme.activeTabBackground : "transparent" }]}
              >
                <Icon size={17} color={theme.icon} strokeWidth={1.8} />
                <Text style={[styles.menuLabel, { color: theme.text }]}>{label}</Text>
                {sortBy === id ? <Check size={16} color={theme.accent} strokeWidth={2.2} /> : null}
              </Pressable>
            ))}
            <View style={[styles.menuDivider, { backgroundColor: theme.hairline }]} />
            <Pressable
              accessibilityRole="button"
              disabled={!notes.length}
              onPress={handleClearTrash}
              style={({ pressed }) => [styles.menuItem, { opacity: !notes.length ? 0.38 : pressed ? 0.58 : 1 }]}
            >
              <Trash2 size={17} color="#C35D51" strokeWidth={1.8} />
              <Text style={[styles.menuLabel, { color: "#C35D51" }]}>Clear Trash</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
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
  menuButton: { width: 40, height: 44, alignItems: "center", justifyContent: "center" },
  noteList: { paddingTop: 0, marginHorizontal: -4 },
  noteRow: {
    minHeight: 64,
    marginBottom: 4,
    borderRadius: 2,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "stretch",
    borderWidth: 1.5
  },
  colorStrip: { width: 4, flexShrink: 0 },
  noteCopy: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 12
  },
  noteTitle: { flex: 1, minWidth: 0, fontSize: 20, fontWeight: "500", letterSpacing: -0.2 },
  noteDate: { fontSize: 14, flexShrink: 0, alignSelf: "center", paddingRight: 14, paddingLeft: 6 },
  checkbox: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 1.4,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13
  },
  empty: { minHeight: 340, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  emptyTitle: { marginTop: 14, fontSize: 17, fontWeight: "600" },
  emptyText: { marginTop: 7, fontSize: 13, lineHeight: 19, textAlign: "center" },
  menu: {
    position: "absolute",
    right: 18,
    width: 208,
    paddingVertical: 7,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    elevation: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.13,
    shadowRadius: 16
  },
  menuHeading: { paddingHorizontal: 15, paddingTop: 8, paddingBottom: 5, fontSize: 11, fontWeight: "600" },
  menuItem: { minHeight: 44, paddingHorizontal: 15, flexDirection: "row", alignItems: "center", gap: 11 },
  menuLabel: { flex: 1, fontSize: 14, fontWeight: "500" },
  menuDivider: { height: StyleSheet.hairlineWidth, marginVertical: 5, marginLeft: 15 }
});
