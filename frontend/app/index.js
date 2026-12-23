import { useCallback, useRef, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Check, Search as SearchIcon } from "lucide-react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppTheme } from "../src/theme/ThemeProvider.js";
import {
  archiveNote,
  createTextNote,
  deleteNote,
  listNotes,
  updateNote,
  setNotesCompletion,
} from "../src/features/notes/noteRepository.js";
import {
  getAppSetting,
  setAppSetting,
} from "../src/features/settings/appSettingsRepository.js";
import {
  NOTE_COLORS,
  getNoteColors,
  getRandomNoteColor,
} from "../src/theme/tokens.js";
import {
  NotesHeader,
  GlassBottomBar,
} from "../src/components/navigation/NotesNavigation.js";
import ConfirmDialog from "../src/components/ui/ConfirmDialog.js";

const SORT_LABELS = {
  recent: "Recently modified",
  created: "Recently created",
  oldestModified: "Oldest modified",
  oldestCreated: "Oldest created",
  alphabetical: "Title A–Z",
};

export function formatNoteDate(value, now = new Date()) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay)
    return date.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
    });
  }
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function NotesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { theme } = useAppTheme();
  const [activeTab, setActiveTab] = useState("notes");
  const [searchQuery, setSearchQuery] = useState("");
  const [notes, setNotes] = useState([]);
  const [viewMode, setViewMode] = useState("list");
  const [sortBy, setSortBy] = useState("recent");
  const [selectedNoteIds, setSelectedNoteIds] = useState([]);
  const [colorPickerVisible, setColorPickerVisible] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const longPressTriggered = useRef(false);
  const notesLoadRequest = useRef(0);
  const isScreenFocused = useRef(false);

  const title = activeTab === "notes" ? "Notes" : "Search";
  const selectionMode = selectedNoteIds.length > 0;

  const refreshNotes = useCallback(
    async (sort = sortBy) => {
      const requestId = ++notesLoadRequest.current;
      const items = await listNotes({ sortBy: sort });
      if (isScreenFocused.current && requestId === notesLoadRequest.current) {
        setNotes(items);
      }
    },
    [sortBy],
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      isScreenFocused.current = true;
      const requestId = ++notesLoadRequest.current;
      (async () => {
        try {
          const [savedView, savedSort] = await Promise.all([
            getAppSetting("notes.viewMode", "list"),
            getAppSetting("notes.sortBy", "recent"),
          ]);
          const validView = savedView === "grid" ? "grid" : "list";
          const validSort = Object.hasOwn(SORT_LABELS, savedSort)
            ? savedSort
            : "recent";
          if (!active) return;
          setViewMode(validView);
          setSortBy(validSort);
          const items = await listNotes({ sortBy: validSort });
          if (active && requestId === notesLoadRequest.current) setNotes(items);
        } catch {
          if (active && requestId === notesLoadRequest.current) {
            Alert.alert(
              "Couldn't load notes",
              "Your local notes could not be loaded. Please try again.",
            );
          }
        }
      })();
      return () => {
        active = false;
        isScreenFocused.current = false;
        notesLoadRequest.current += 1;
      };
    }, []),
  );

  const toggleNoteSelection = useCallback((noteId) => {
    setSelectedNoteIds((current) =>
      current.includes(noteId)
        ? current.filter((id) => id !== noteId)
        : [...current, noteId],
    );
  }, []);

  const clearSelection = useCallback(() => setSelectedNoteIds([]), []);

  const selectAllNotes = useCallback(() => {
    setSelectedNoteIds(notes.map((note) => note.id));
  }, [notes]);

  const updateSelectedCompletion = useCallback(async () => {
    const selectedNotes = notes.filter((note) => selectedNoteIds.includes(note.id));
    if (!selectedNotes.length) return;

    const shouldComplete = !selectedNotes.every((note) => note.isCompleted);
    await setNotesCompletion(
      selectedNotes.map((note) => note.id),
      shouldComplete,
    );
    clearSelection();
    await refreshNotes();
  }, [clearSelection, notes, refreshNotes, selectedNoteIds]);

  const handleCheckSelectedNotes = useCallback(async () => {
    try {
      await updateSelectedCompletion();
    } catch {
      Alert.alert("Couldn't update notes", "The selected notes could not be checked. Please try again.");
      await refreshNotes();
    }
  }, [refreshNotes, updateSelectedCompletion]);

  const handleSelectionMenuAction = useCallback(async (action) => {
    if (action === "check") {
      await handleCheckSelectedNotes();
      return;
    }

    const labels = {
      duplicate: "Duplicate note",
      pin: "Pin",
      send: "Send",
      lock: "Lock",
    };
    Alert.alert(
      labels[action] || "Coming soon",
      "This action will be available in a future update.",
    );
  }, [handleCheckSelectedNotes]);

  const handleSelectionAction = useCallback(async (action) => {
    if (action === "check") {
      await handleCheckSelectedNotes();
      return;
    }
    if (action === "color") {
      setColorPickerVisible(true);
      return;
    }
    if (action === "archive") {
      setConfirmDialog({
        title: "Archive selected notes?",
        message: "These notes will be removed from your main list. You can restore them from Archive.",
        confirmLabel: "Archive",
        onConfirm: async () => {
          setConfirmDialog(null);
          try {
            for (const noteId of selectedNoteIds) await archiveNote(noteId);
            clearSelection();
            await refreshNotes();
          } catch {
            Alert.alert("Couldn't archive notes", "Some selected notes could not be archived. Please try again.");
            await refreshNotes();
          }
        },
      });
      return;
    }
    if (action === "delete") {
      setConfirmDialog({
        title: "Delete selected notes?",
        message: "Move these notes to Trash? You can restore them later.",
        confirmLabel: "Move to Trash",
        destructive: true,
        onConfirm: async () => {
          setConfirmDialog(null);
          try {
            for (const noteId of selectedNoteIds) await deleteNote(noteId);
            clearSelection();
            await refreshNotes();
          } catch {
            Alert.alert("Couldn't delete notes", "Some selected notes could not be moved to Trash. Please try again.");
            await refreshNotes();
          }
        },
      });
      return;
    }
    const messages = {
      reminder: "Reminders will be available in a future update.",
    };
    Alert.alert("Coming soon", messages[action] || "This action will be available in a future update.");
  }, [clearSelection, notes, refreshNotes, selectedNoteIds, handleCheckSelectedNotes]);

  const applyNoteColor = useCallback(
    async (colorId) => {
      try {
        for (const noteId of selectedNoteIds) {
          await updateNote(noteId, { color: colorId });
        }
        await refreshNotes();
        setColorPickerVisible(false);
      } catch {
        Alert.alert(
          "Couldn't update color",
          "The selected notes could not be recolored. Please try again.",
        );
      }
    },
    [refreshNotes, selectedNoteIds],
  );

  const handleMenuAction = useCallback(
    async (action, value) => {
      try {
        if (action === "view") {
          await setAppSetting("notes.viewMode", value);
          setViewMode(value);
        } else if (action === "sort") {
          await setAppSetting("notes.sortBy", value);
          setSortBy(value);
          await refreshNotes(value);
        } else if (action === "sync") {
          Alert.alert(
            "Connect an account",
            "Google account linking and cloud sync are coming in a future update. Your notes remain saved on this device.",
          );
        } else if (action === "more") {
          router.push("/more");
        }
      } catch {
        Alert.alert(
          "Couldn't save preference",
          "Your preference could not be saved. Please try again.",
        );
      }
    },
    [refreshNotes, router],
  );

  const handleCreateNote = useCallback(async () => {
    try {
      const noteId = await createTextNote({
        body: "",
        color: getRandomNoteColor(),
      });
      router.push({ pathname: "/note/[id]", params: { id: noteId } });
    } catch {
      Alert.alert(
        "Couldn't create note",
        "The note could not be created on this device. Please try again.",
      );
    }
  }, [router]);

  const openNote = (noteId) =>
    router.push({ pathname: "/note/[id]", params: { id: noteId } });

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar
        barStyle={theme.mode === "dark" ? "light-content" : "dark-content"}
      />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 64,
            paddingBottom: Math.max(insets.bottom, 12) + 112,
            paddingHorizontal: 8,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {activeTab === "notes" ? (
          notes.length ? (
            <View
              style={viewMode === "grid" ? styles.noteGrid : styles.noteList}
            >
              {notes.map((note) => (
                <Pressable
                  key={note.id}
                  accessibilityRole="button"
                  accessibilityLabel={note.title || "Untitled note"}
                  accessibilityState={{
                    selected: selectedNoteIds.includes(note.id),
                  }}
                  delayLongPress={450}
                  onPressIn={() => {
                    longPressTriggered.current = false;
                  }}
                  onLongPress={() => {
                    longPressTriggered.current = true;
                    if (!selectedNoteIds.includes(note.id))
                      setSelectedNoteIds((current) => [...current, note.id]);
                  }}
                  onPress={() => {
                    if (longPressTriggered.current) {
                      longPressTriggered.current = false;
                      return;
                    }
                    selectionMode
                      ? toggleNoteSelection(note.id)
                      : openNote(note.id);
                  }}
                  style={({ pressed }) => {
                    const colors = getNoteColors(note.color, theme.mode);
                    return [
                      viewMode === "grid" ? styles.gridNote : styles.noteRow,
                      {
                        backgroundColor: colors.surface,
                        opacity: pressed ? 0.78 : 1,
                        borderColor: selectedNoteIds.includes(note.id)
                          ? theme.accent
                          : "rgba(70,70,60,0.08)",
                        borderWidth: 1.5,
                      },
                    ];
                  }}
                >
                  <View
                    style={[
                      styles.noteColorStrip,
                      {
                        backgroundColor: getNoteColors(note.color, theme.mode)
                          .accent,
                        width: viewMode === "grid" ? "100%" : 4,
                        height: viewMode === "grid" ? 4 : "100%",
                        borderRadius: 0,
                      },
                    ]}
                  />
                  <View
                    style={
                      viewMode === "grid"
                        ? styles.gridNoteContent
                        : styles.noteRowContent
                    }
                  >
                    <Text
                      numberOfLines={viewMode === "grid" ? 3 : 1}
                      style={[
                        styles.noteTitle,
                        viewMode === "list" && styles.listNoteTitle,
                        {
                          color: theme.text,
                          opacity: note.isCompleted ? 0.55 : 1,
                          textDecorationLine: note.isCompleted
                            ? "line-through"
                            : "none",
                        },
                      ]}
                    >
                      {note.title || "Untitled note"}
                    </Text>
                  </View>
                  {selectionMode ? (
                    <View
                      style={[
                        styles.selectionCheckbox,
                        viewMode === "grid"
                          ? styles.gridSelectionCheckbox
                          : styles.listSelectionCheckbox,
                        {
                          backgroundColor: selectedNoteIds.includes(note.id)
                            ? theme.accent
                            : "rgba(255,255,255,0.72)",
                          borderColor: selectedNoteIds.includes(note.id)
                            ? theme.accent
                            : theme.secondaryText,
                        },
                      ]}
                    >
                      {selectedNoteIds.includes(note.id) ? (
                        <Check size={13} color="#FFFFFF" strokeWidth={3} />
                      ) : null}
                    </View>
                  ) : (
                    <Text
                      style={[
                        styles.noteDate,
                        viewMode === "grid"
                          ? styles.gridNoteDate
                          : styles.listNoteDate,
                        { color: theme.secondaryText },
                      ]}
                    >
                      {formatNoteDate(note.updatedAt)}
                    </Text>
                  )}
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <View
                style={[
                  styles.emptyIcon,
                  {
                    backgroundColor: theme.glassSurface,
                    borderColor: theme.glassBorder,
                  },
                ]}
              >
                <Text
                  style={[styles.emptyGlyph, { color: theme.secondaryText }]}
                >
                  ✳
                </Text>
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                A little room to think.
              </Text>
              <Text
                style={[
                  styles.emptyDescription,
                  { color: theme.secondaryText },
                ]}
              >
                Your notes will live here. Start with one thought, a list, or
                anything worth keeping.
              </Text>
            </View>
          )
        ) : (
          <View style={styles.searchContent}>
            <Text style={[styles.searchHeading, { color: theme.text }]}>
              Find a note
            </Text>
            <Text
              style={[styles.searchDescription, { color: theme.secondaryText }]}
            >
              Search your titles, writing, and checklists.
            </Text>
            <View
              style={[
                styles.searchField,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.glassBorder,
                },
              ]}
            >
              <SearchIcon size={19} color={theme.mutedIcon} strokeWidth={1.8} />
              <TextInput
                accessibilityLabel="Search notes"
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search notes"
                placeholderTextColor={theme.secondaryText}
                selectionColor={theme.accent}
                style={[styles.searchInput, { color: theme.text }]}
                returnKeyType="search"
              />
            </View>
            <Text style={[styles.searchHint, { color: theme.secondaryText }]}>
              Search will connect to your local notes in a later step.
            </Text>
          </View>
        )}
      </ScrollView>

      <NotesHeader
        topInset={insets.top}
        theme={theme}
        onMenuAction={handleMenuAction}
        viewMode={viewMode}
        sortBy={sortBy}
        selectionMode={selectionMode}
        selectedCount={selectedNoteIds.length}
        totalCount={notes.length}
        onExitSelection={clearSelection}
        onToggleAll={selectAllNotes}
        onSelectionMenuAction={handleSelectionMenuAction}
      />
      <GlassBottomBar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          clearSelection();
        }}
        onCreateNote={handleCreateNote}
        bottomInset={insets.bottom}
        theme={theme}
        selectionMode={selectionMode}
        selectedCount={selectedNoteIds.length}
        onSelectionAction={handleSelectionAction}
      />
      <Modal
        visible={colorPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setColorPickerVisible(false)}
      >
        <View style={styles.colorModalBackdrop}>
          <Pressable
            accessibilityLabel="Close color picker"
            onPress={() => setColorPickerVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              styles.colorModal,
              {
                backgroundColor: theme.surface,
                borderColor: theme.glassBorder,
              },
            ]}
          >
            <View style={styles.colorModalHeader}>
              <View>
                <Text style={[styles.colorModalTitle, { color: theme.text }]}>
                  Note color
                </Text>
                <Text
                  style={[
                    styles.colorModalDescription,
                    { color: theme.secondaryText },
                  ]}
                >
                  Apply to {selectedNoteIds.length}{" "}
                  {selectedNoteIds.length === 1 ? "note" : "notes"}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close color picker"
                onPress={() => setColorPickerVisible(false)}
                style={styles.colorModalClose}
              >
                <Text
                  style={[
                    styles.colorModalCloseText,
                    { color: theme.secondaryText },
                  ]}
                >
                  ×
                </Text>
              </Pressable>
            </View>
            <View style={styles.colorOptions}>
              {NOTE_COLORS.map((color) => {
                const colors = getNoteColors(color.id, theme.mode);
                return (
                  <Pressable
                    key={color.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Apply ${color.id} note color`}
                    onPress={() => applyNoteColor(color.id)}
                    style={({ pressed }) => [
                      styles.colorOption,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.accent,
                        opacity: pressed ? 0.65 : 1,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.colorOptionSwatch,
                        { backgroundColor: colors.accent },
                      ]}
                    />
                    <Text
                      style={[styles.colorOptionLabel, { color: theme.text }]}
                    >
                      {color.id.charAt(0).toUpperCase() + color.id.slice(1)}
                    </Text>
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
  scrollContent: { flexGrow: 1 },
  noteList: { paddingTop: 0, marginHorizontal: -4 },
  noteRow: {
    minHeight: 64,
    marginBottom: 4,
    borderRadius: 2,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "stretch",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(70,70,60,0.08)",
  },
  noteGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 0 },
  gridNote: {
    width: "48%",
    minHeight: 116,
    borderRadius: 2,
    overflow: "hidden",
    paddingBottom: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(70,70,60,0.08)",
  },
  noteColorStrip: { flexShrink: 0 },
  gridNoteContent: { flex: 1, paddingHorizontal: 12, paddingTop: 12 },
  gridNoteDate: {
    alignSelf: "flex-start",
    marginTop: 12,
    paddingHorizontal: 12,
  },
  noteRowContent: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 13,
    paddingVertical: 12,
    justifyContent: "center",
  },
  noteTitle: { fontSize: 16, fontWeight: "500", letterSpacing: -0.2 },
  noteDate: {
    fontSize: 12,
    flexShrink: 0,
    alignSelf: "center",
    paddingRight: 14,
  },
  listNoteTitle: { fontSize: 20 },
  listNoteDate: { fontSize: 14 },
  selectionCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  listSelectionCheckbox: { alignSelf: "center", marginHorizontal: 14 },
  gridSelectionCheckbox: { position: "absolute", top: 12, right: 12 },
  colorModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15,16,13,0.34)",
    justifyContent: "flex-end",
    padding: 14,
  },
  colorModal: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
    paddingBottom: 24,
  },
  colorModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  colorModalTitle: { fontSize: 18, fontWeight: "700", letterSpacing: -0.3 },
  colorModalDescription: { marginTop: 4, fontSize: 12 },
  colorModalClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(120,120,110,0.10)",
  },
  colorModalCloseText: { fontSize: 24, lineHeight: 27, fontWeight: "300" },
  colorOptions: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  colorOption: {
    width: "48%",
    minHeight: 54,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 10,
  },
  colorOptionSwatch: { width: 16, height: 16, borderRadius: 8 },
  colorOptionLabel: { fontSize: 13, fontWeight: "600" },
  emptyState: {
    flex: 1,
    minHeight: 430,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  emptyIcon: {
    width: 66,
    height: 66,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  emptyGlyph: { fontSize: 29, fontWeight: "300" },
  emptyTitle: {
    fontSize: 21,
    lineHeight: 28,
    fontWeight: "600",
    letterSpacing: -0.45,
    textAlign: "center",
  },
  emptyDescription: {
    maxWidth: 290,
    marginTop: 9,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  searchContent: { paddingTop: 12 },
  searchHeading: { fontSize: 25, fontWeight: "600", letterSpacing: -0.6 },
  searchDescription: { marginTop: 7, fontSize: 14, lineHeight: 21 },
  searchField: {
    minHeight: 52,
    marginTop: 24,
    paddingHorizontal: 15,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
  },
  searchInput: { flex: 1, minHeight: 50, fontSize: 15 },
  searchHint: { marginTop: 14, fontSize: 12, lineHeight: 18 },
});
