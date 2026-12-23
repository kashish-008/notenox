import { useCallback, useRef, useState } from "react";
import {
  Alert,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useNoteSelection } from "../src/features/notes/useNoteSelection.js";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Archive,
  Check,
  Lock,
  MoreVertical,
  Palette,
  Send,
  Trash2,
} from "lucide-react-native";
import {
  archiveNote,
  deleteNote,
  getNoteById,
  listAllNotes,
  unarchiveNote,
  updateNote,
  setNotesCompletion,
} from "../src/features/notes/noteRepository.js";
import { PageHeader } from "../src/components/navigation/PageHeader.js";
import { NotesHeader } from "../src/components/navigation/NotesNavigation.js";
import { GlassBottomBar } from "../src/components/navigation/NotesNavigation.js";
import { useAppTheme } from "../src/theme/ThemeProvider.js";
import NoteListRow from "../src/components/notes/NoteListRow.js";
import { isNoteLocked } from "../src/features/notes/noteLockRepository.js";
import ConfirmDialog from "../src/components/ui/ConfirmDialog.js";
import NoteColorPicker from "../src/components/notes/NoteColorPicker.js";
import { formatNoteDate as formatSharedNoteDate } from "../src/features/notes/dateFormatting.js";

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
  const {
    selectedNotes,
    selectionMode,
    toggleSelection,
    clearSelection,
    selectAll,
  } = useNoteSelection(notes, selectedIds, setSelectedIds);
  const selectedNote = notes.find((note) => note.id === selectedIds[0]);

  const refresh = useCallback(async () => {
    const requestId = ++notesLoadRequest.current;
    try {
      const items = await listAllNotes();
      if (!isScreenFocused.current || requestId !== notesLoadRequest.current)
        return;
      setNotes(items);
      setSelectedIds((current) =>
        current.filter((id) => items.some((note) => note.id === id)),
      );
    } catch {
      if (isScreenFocused.current && requestId === notesLoadRequest.current) {
        Alert.alert(
          "Couldn't load notes",
          "All notes could not be loaded from this device.",
        );
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      isScreenFocused.current = true;
      refresh();
      return () => {
        isScreenFocused.current = false;
        notesLoadRequest.current += 1;
      };
    }, [refresh]),
  );

  const handleAction = useCallback(
    async (action) => {
      if (!selectedIds.length) return;
      try {
        if (action === "check") {
          const shouldComplete = !selectedNotes.every(
            (note) => note.isCompleted,
          );
          await setNotesCompletion(
            selectedNotes.map((note) => note.id),
            shouldComplete,
          );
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
                Alert.alert(
                  "Couldn't delete notes",
                  "Some selected notes could not be moved to Trash.",
                );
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
            const checklistText = (note.checklistItems || [])
              .map((item) => `${item.isCompleted ? "☑" : "☐"} ${item.content}`)
              .join("\n");
            const text = [note.title, note.body || checklistText]
              .filter(Boolean)
              .join("\n\n");
            await Share.share({
              title: note.title || "Notenox note",
              message: text || " ",
            });
          } else {
            router.push({
              pathname: "/note-lock/[id]",
              params: {
                id,
                action: (await isNoteLocked(id)) ? "unlock" : "lock",
                returnTo: "/all-notes",
              },
            });
          }
        }
      } catch {
        Alert.alert(
          "Couldn't complete action",
          "The selected notes could not be updated. Please try again.",
        );
        await refresh();
      }
    },
    [clearSelection, refresh, router, selectedIds, selectedNote, selectedNotes],
  );

  const applyNoteColor = useCallback(
    async (colorId) => {
      try {
        for (const note of selectedNotes)
          await updateNote(note.id, { color: colorId });
        setColorPickerVisible(false);
        clearSelection();
        await refresh();
      } catch {
        Alert.alert(
          "Couldn't update color",
          "The selected notes could not be recolored. Please try again.",
        );
      }
    },
    [clearSelection, refresh, selectedNotes],
  );

  const actions = [
    {
      id: "archive",
      label:
        selectedNotes.length && selectedNotes.every((note) => note.archivedAt)
          ? "Unarchive"
          : "Archive",
      Icon: Archive,
    },
    { id: "delete", label: "Delete", Icon: Trash2, destructive: true },
    { id: "color", label: "Color", Icon: Palette },
    { id: "check", label: "Check", Icon: Check },
    {
      id: "more",
      label: "More",
      Icon: MoreVertical,
      isMore: true,
      disabled: selectedIds.length !== 1,
    },
  ];
  const moreActions = [
    { id: "send", label: "Send", Icon: Send },
    { id: "lock", label: "Lock", Icon: Lock },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar
        barStyle={theme.mode === "dark" ? "light-content" : "dark-content"}
        backgroundColor={theme.header}
      />
      {!selectionMode ? (
        <PageHeader
          title="All Notes"
          theme={theme}
          onBack={() => router.back()}
          topInset={insets.top}
        />
      ) : null}
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 64,
          paddingHorizontal: 8,
          paddingBottom:
            Math.max(insets.bottom, 12) + (selectionMode ? 112 : 24),
        }}
        showsVerticalScrollIndicator={false}
      >
        {notes.length ? (
          <View style={styles.noteList}>
            {notes.map((note) => {
              const selected = selectedIds.includes(note.id);
              return (
                <NoteListRow
                  key={note.id}
                  note={note}
                  selected={selected}
                  selectionMode={selectionMode}
                  showArchiveIcon={Boolean(note.archivedAt)}
                  theme={theme}
                  dateLabel={formatSharedNoteDate(note.updatedAt)}
                  onPressIn={() => {
                    longPressTriggered.current = false;
                  }}
                  onLongPress={() => {
                    longPressTriggered.current = true;
                    if (!selected)
                      setSelectedIds((current) => [...current, note.id]);
                  }}
                  onPress={() => {
                    if (longPressTriggered.current) {
                      longPressTriggered.current = false;
                      return;
                    }
                    if (selectionMode) toggleSelection(note.id);
                    else
                      router.push({
                        pathname: "/note/[id]",
                        params: { id: note.id, returnTo: "/all-notes" },
                      });
                  }}
                />
              );
            })}
          </View>
        ) : (
          <View style={styles.empty}>
            <Archive size={28} color={theme.secondaryText} strokeWidth={1.6} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              No notes yet
            </Text>
            <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
              All your active and archived notes will appear here.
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
          totalCount={notes.length}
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
          selectionMode={selectionMode}
          selectedCount={selectedIds.length}
          onSelectionAction={handleAction}
          selectionActions={actions}
          selectionMoreActions={moreActions}
        />
      ) : null}
      <NoteColorPicker
        visible={colorPickerVisible}
        selectedCount={selectedIds.length}
        theme={theme}
        onClose={() => setColorPickerVisible(false)}
        onApply={applyNoteColor}
      />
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
  empty: {
    minHeight: 320,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  emptyTitle: { marginTop: 14, fontSize: 17, fontWeight: "600" },
  emptyText: {
    marginTop: 7,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
});
