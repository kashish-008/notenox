import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  AppState,
  BackHandler,
  Share,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Check,
  Ellipsis,
  Palette,
  Pencil,
  Search,
  Share2,
  Bell,
  Lock,
  Archive,
  Trash2,
} from "lucide-react-native";
import {
  archiveNote,
  getNoteById,
  updateNote,
  deleteNote,
} from "../../src/features/notes/noteRepository.js";
import {
  addChecklistItem,
  updateChecklistItem,
} from "../../src/features/notes/checklistRepository.js";
import { getNoteColors, NOTE_COLORS } from "../../src/theme/tokens.js";
import {
  isNoteLocked,
  isNoteUnlockedInSession,
  clearNoteUnlockFor,
} from "../../src/features/notes/noteLockRepository.js";
import { useAppTheme } from "../../src/theme/ThemeProvider.js";
import {
  enqueueDraftSave,
  flushScheduledDraft,
} from "../../src/features/notes/noteOperations.js";

const DOUBLE_TAP_DELAY = 320;
const MENU_ACTIONS = [
  { id: "check", label: "Check", icon: Check },
  { id: "send", label: "Send", icon: Share2 },
  { id: "reminder", label: "Reminder", icon: Bell },
  { id: "find", label: "Find", icon: Search },
  { id: "lock", label: "Lock", icon: Lock },
  { id: "archive", label: "Archive", icon: Archive },
  { id: "delete", label: "Delete", icon: Trash2, destructive: true },
];

export default function NoteEditorScreen() {
  const params = useLocalSearchParams();
  const noteId = Array.isArray(params.id) ? params.id[0] : params.id;
  const returnTo = Array.isArray(params.returnTo)
    ? params.returnTo[0]
    : params.returnTo || "/";
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { mode: appearanceMode } = useAppTheme();
  const isDark = appearanceMode === "dark";
  const { height: windowHeight } = useWindowDimensions();
  const theme = isDark
    ? {
        text: "#F1F0E9",
        muted: "#A4A59D",
        placeholder: "#777970",
        line: "rgba(30,35,28,0.15)",
        toolbar: "rgba(32,33,29,0.92)",
        menu: "#292A25",
        destructive: "#D85C55",
      }
    : {
        text: "#242520",
        muted: "#74766D",
        placeholder: "#898B82",
        line: "rgba(89,86,68,0.15)",
        toolbar: "rgba(255,255,255,0.88)",
        menu: "#FFFDF9",
        destructive: "#C74740",
      };

  const [note, setNote] = useState(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [editorBody, setEditorBody] = useState("");
  const [checklistItems, setChecklistItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [colorVisible, setColorVisible] = useState(false);
  const [findVisible, setFindVisible] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [saveStatus, setSaveStatus] = useState("Saved");
  const timerRef = useRef(null);
  const saveQueueRef = useRef(Promise.resolve());
  const latestDraftRef = useRef({ title: "", body: "" });
  const lastQueuedDraftRef = useRef(null);
  const mountedRef = useRef(true);
  const loadedRef = useRef(false);
  const lastTapRef = useRef(0);
  const titleInputRef = useRef(null);
  const bodyInputRef = useRef(null);
  const relockOnResumeRef = useRef(false);
  const backgroundSaveRef = useRef(Promise.resolve(true));
  const isChecklistRef = useRef(false);

  const noteColors = useMemo(
    () => getNoteColors(note?.color, isDark ? "dark" : "light"),
    [isDark, note?.color],
  );
  const completed = Boolean(note?.isCompleted);
  const isChecklist = note?.type === "checklist";
  const lineCount = Math.max(32, Math.ceil(windowHeight / 26) + 12);

  const loadNote = useCallback(async () => {
    try {
      if ((await isNoteLocked(noteId)) && !isNoteUnlockedInSession(noteId)) {
        router.replace({
          pathname: "/note-lock/[id]",
          params: { id: noteId, action: "unlock", returnTo },
        });
        return;
      }
      const value = await getNoteById(noteId);
      if (!value || value.deletedAt) {
        Alert.alert("Note unavailable", "This note could not be found.");
        router.back();
        return;
      }
      const draft = { title: value.title || "", body: value.body || "" };
      isChecklistRef.current = value.type === "checklist";
      setNote(value);
      setTitle(draft.title);
      setBody(draft.body);
      setEditorBody(draft.body);
      setChecklistItems(value.checklistItems || []);
      latestDraftRef.current = draft;
      lastQueuedDraftRef.current = draft;
      loadedRef.current = true;
      setLoading(false);
    } catch {
      Alert.alert(
        "Couldn't open note",
        "The note could not be opened from local storage.",
      );
      router.back();
    }
  }, [noteId, returnTo, router]);

  const persistDraft = useCallback(
    (draft) => {
      if (!loadedRef.current) return Promise.resolve();

      const result = enqueueDraftSave(
        saveQueueRef,
        lastQueuedDraftRef,
        draft,
        async (snapshot) => {
          const updated = await updateNote(noteId, {
            title: snapshot.title,
            ...(isChecklistRef.current ? {} : { body: snapshot.body }),
          });
          if (
            mountedRef.current &&
            latestDraftRef.current.title === snapshot.title &&
            latestDraftRef.current.body === snapshot.body
          ) {
            setSaveStatus("Saved");
            setNote((current) =>
              current
                ? {
                    ...current,
                    title: snapshot.title,
                    body: snapshot.body,
                    updatedAt: updated.updatedAt,
                  }
                : current,
            );
          }
        },
      );

      if (result.queued && mountedRef.current) setSaveStatus("Saving");
      result.promise.catch(() => {
        if (mountedRef.current) setSaveStatus("Couldn't save");
      });
      return result.promise;
    },
    [noteId],
  );

  useEffect(() => {
    mountedRef.current = true;
    loadNote();
    return () => {
      mountedRef.current = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
        if (loadedRef.current)
          persistDraft(latestDraftRef.current).catch(() => undefined);
      }
    };
  }, [loadNote, persistDraft]);

  const scheduleSave = useCallback(
    (draft) => {
      latestDraftRef.current = draft;
      setSaveStatus("Unsaved");
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        persistDraft(draft).catch(() => undefined);
      }, 450);
    },
    [persistDraft],
  );

  const flushDraft = useCallback(async () => {
    await flushScheduledDraft({
      timerRef,
      latestDraftRef,
      persistDraft,
    });
  }, [persistDraft]);

  const handleBack = useCallback(async () => {
    try {
      await flushDraft();
      clearNoteUnlockFor(noteId);
      router.back();
    } catch {
      Alert.alert(
        "Changes not saved",
        "Your latest changes could not be saved locally. Stay on this note and try again.",
      );
    }
  }, [flushDraft, noteId, router]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active" && loadedRef.current) {
        relockOnResumeRef.current = true;
        setNote(null);
        setLoading(true);
        setEditing(false);
        clearNoteUnlockFor(noteId);
        backgroundSaveRef.current = flushDraft()
          .then(() => true)
          .catch(() => false);
      } else if (state === "active" && relockOnResumeRef.current) {
        relockOnResumeRef.current = false;
        (async () => {
          const saved = await backgroundSaveRef.current;
          if (!saved) {
            Alert.alert(
              "Changes not saved",
              "Your latest note changes could not be saved. Reopen the note to try again.",
            );
            router.replace(returnTo);
            return;
          }
          const locked = await isNoteLocked(noteId);
          if (locked) {
            router.replace({
              pathname: "/note-lock/[id]",
              params: { id: noteId, action: "unlock", returnTo },
            });
          } else {
            loadNote();
          }
        })();
      }
    });
    return () => subscription.remove();
  }, [flushDraft, loadNote, noteId, returnTo, router]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        (async () => {
          try {
            await flushDraft();
            clearNoteUnlockFor(noteId);
            router.back();
          } catch {
            Alert.alert(
              "Changes not saved",
              "Your latest changes could not be saved locally. Stay on this note and try again.",
            );
          }
        })();
        return true;
      },
    );
    return () => subscription.remove();
  }, [editing, flushDraft, noteId, router]);

  const enterEditMode = useCallback(async () => {
    if (completed || loading) return;
    setEditorBody(body);
    setEditing(true);
  }, [body, completed, loading]);

  const handleContentTap = useCallback(() => {
    if (editing || completed || loading) return;
    const now = Date.now();
    if (now - lastTapRef.current <= DOUBLE_TAP_DELAY) {
      lastTapRef.current = 0;
      enterEditMode();
    } else {
      lastTapRef.current = now;
    }
  }, [completed, editing, enterEditMode, loading]);

  useEffect(() => {
    if (!editing || completed || loading || isChecklist) return undefined;

    const frame = requestAnimationFrame(() => {
      bodyInputRef.current?.focus();
    });

    return () => cancelAnimationFrame(frame);
  }, [completed, editing, isChecklist, loading]);

  const toggleCompleted = useCallback(async () => {
    try {
      await flushDraft();
      const updated = await updateNote(noteId, { isCompleted: !completed });
      setNote(updated);
      setTitle(updated.title || "");
      setBody(updated.body || "");
      latestDraftRef.current = {
        title: updated.title || "",
        body: updated.body || "",
      };
      lastQueuedDraftRef.current = latestDraftRef.current;
      setEditing(false);
      setMenuVisible(false);
    } catch {
      Alert.alert(
        "Couldn't update note",
        "The completion state could not be saved. Please try again.",
      );
    }
  }, [completed, flushDraft, noteId]);

  const handleColorChange = useCallback(
    async (colorId) => {
      try {
        await flushDraft();
        const updated = await updateNote(noteId, { color: colorId });
        setNote(updated);
        setColorVisible(false);
      } catch {
        Alert.alert(
          "Couldn't change color",
          "The note color could not be saved. Please try again.",
        );
      }
    },
    [flushDraft, noteId],
  );

  const handleDelete = useCallback(() => {
    setMenuVisible(false);
    Alert.alert(
      "Move note to Trash?",
      "You can restore this note from Trash later.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Move to Trash",
          style: "destructive",
          onPress: async () => {
            try {
              await flushDraft();
              await deleteNote(noteId);
              clearNoteUnlockFor(noteId);
              router.back();
            } catch {
              Alert.alert(
                "Couldn't delete note",
                "The note could not be moved to Trash.",
              );
            }
          },
        },
      ],
    );
  }, [flushDraft, noteId, router]);

  const handleArchive = useCallback(() => {
    setMenuVisible(false);
    Alert.alert(
      "Archive note?",
      "This note will be removed from your main notes list. You can restore it from Archive.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Archive",
          onPress: async () => {
            try {
              await flushDraft();
              await archiveNote(noteId);
              clearNoteUnlockFor(noteId);
              router.back();
            } catch {
              Alert.alert(
                "Couldn't archive note",
                "The note could not be moved to Archive. Please try again.",
              );
            }
          },
        },
      ],
    );
  }, [flushDraft, noteId, router]);

  const handleMenuAction = useCallback(
    async (action) => {
      setMenuVisible(false);
      if (action === "check") {
        toggleCompleted();
      } else if (action === "delete") {
        handleDelete();
      } else if (action === "archive") {
        handleArchive();
      } else if (action === "find") {
        setFindQuery("");
        setFindVisible(true);
      } else if (action === "lock" || action === "send") {
        try {
          await flushDraft();
          if (action === "lock") {
            router.push({
              pathname: "/note-lock/[id]",
              params: { id: noteId, action: "lock", returnTo },
            });
          } else {
            const value = await getNoteById(noteId);
            const checklistText = (value?.checklistItems || [])
              .map((item) => `${item.isCompleted ? "☑" : "☐"} ${item.content}`)
              .join("\n");
            const message = [value?.title, value?.body || checklistText]
              .filter(Boolean)
              .join("\n\n");
            await Share.share({
              title: value?.title || "Notenox note",
              message: message || " ",
            });
          }
        } catch {
          Alert.alert(
            action === "lock" ? "Couldn't lock note" : "Couldn't share note",
            "Please try again.",
          );
        }
      } else if (action === "reminder") {
        Alert.alert(
          "Reminder",
          "Reminders will be available in a future update.",
        );
      }
    },
    [
      flushDraft,
      handleArchive,
      handleDelete,
      noteId,
      returnTo,
      router,
      toggleCompleted,
    ],
  );

  const saveAndReturnToView = useCallback(async () => {
    try {
      await flushDraft();
      setEditing(false);
    } catch {
      Alert.alert(
        "Changes not saved",
        "Your latest changes could not be saved. Please try again.",
      );
    }
  }, [flushDraft]);

  const updateItem = useCallback(
    async (itemId, changes) => {
      try {
        const updated = await updateChecklistItem(itemId, changes);
        setChecklistItems((items) =>
          items.map((item) => (item.id === itemId ? updated : item)),
        );
        const refreshedNote = await getNoteById(noteId);
        setNote(refreshedNote);
      } catch {
        Alert.alert(
          "Couldn't update item",
          "The checklist item could not be saved.",
        );
      }
    },
    [noteId],
  );

  const addItem = useCallback(async () => {
    try {
      const item = await addChecklistItem({ noteId, content: "New item" });
      setChecklistItems((items) => [...items, item]);
    } catch {
      Alert.alert("Couldn't add item", "A checklist item could not be added.");
    }
  }, [noteId]);

  if (loading || !note) {
    return (
      <View
        style={[
          styles.loading,
          { backgroundColor: isDark ? "#171815" : "#F6F5F1" },
        ]}
      />
    );
  }

  const displayTitle = title.trim() || "Untitled note";
  const noteSurface = noteColors.surface;
  const headerColor = noteColors.accent;
  const headerTextColor = "#242520";
  const mutedContent = completed ? 0.52 : 1;

  return (
    <View style={[styles.screen, { backgroundColor: noteSurface }]}>
      <StatusBar barStyle="dark-content" backgroundColor={headerColor} />
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View
          style={[
            styles.toolbar,
            { paddingTop: insets.top + 5, backgroundColor: headerColor },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              editing ? "Save and return to view" : "Back to notes"
            }
            onPress={editing ? saveAndReturnToView : handleBack}
            style={styles.toolbarButton}
          >
            {editing ? (
              <Check size={23} color={headerTextColor} strokeWidth={2.1} />
            ) : (
              <ArrowLeft size={22} color={headerTextColor} strokeWidth={1.9} />
            )}
          </Pressable>

          {editing ? (
            <TextInput
              ref={titleInputRef}
              accessibilityLabel="Note title"
              value={title}
              onChangeText={(value) => {
                setTitle(value);
                scheduleSave({ title: value, body });
              }}
              placeholder="Title"
              placeholderTextColor="rgba(36,37,32,0.58)"
              selectionColor={headerTextColor}
              style={[styles.toolbarTitleInput, { color: headerTextColor }]}
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => bodyInputRef.current?.focus()}
            />
          ) : (
            <Pressable
              disabled={completed}
              onPress={handleContentTap}
              style={styles.toolbarTitlePressable}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.toolbarTitle,
                  {
                    color: headerTextColor,
                    opacity: mutedContent,
                    textDecorationLine: completed ? "line-through" : "none",
                  },
                ]}
              >
                {displayTitle}
              </Text>
            </Pressable>
          )}

          {!editing && !completed ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit note"
              onPress={enterEditMode}
              style={styles.toolbarButton}
            >
              <Pencil size={19} color={headerTextColor} strokeWidth={1.9} />
            </Pressable>
          ) : completed ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Change note color"
              onPress={() => setColorVisible(true)}
              style={styles.toolbarButton}
            >
              <Palette size={20} color={headerTextColor} strokeWidth={1.8} />
            </Pressable>
          ) : (
            <View style={styles.toolbarButton} />
          )}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="More note actions"
            onPress={() => setMenuVisible(true)}
            style={styles.toolbarButton}
          >
            <Ellipsis size={22} color={headerTextColor} strokeWidth={2} />
          </Pressable>
        </View>

        {findVisible ? (
          <View style={styles.findBar}>
            <Search size={17} color={theme.muted} />
            <TextInput
              value={findQuery}
              onChangeText={setFindQuery}
              placeholder="Find in this note"
              placeholderTextColor={theme.placeholder}
              style={[styles.findInput, { color: theme.text }]}
              autoFocus
            />
            <Text style={[styles.findCount, { color: theme.muted }]}>
              {findQuery
                ? isChecklist
                  ? checklistItems.filter((item) =>
                      item.content
                        .toLowerCase()
                        .includes(findQuery.toLowerCase()),
                    ).length
                  : body.toLowerCase().split(findQuery.toLowerCase()).length - 1
                : ""}
            </Text>
            <Pressable onPress={() => setFindVisible(false)}>
              <Text style={[styles.closeFind, { color: theme.text }]}>
                Done
              </Text>
            </Pressable>
          </View>
        ) : null}

        {isChecklist ? (
          <ScrollView
            contentContainerStyle={[
              styles.checklistContent,
              { paddingBottom: Math.max(insets.bottom, 20) + 30 },
            ]}
          >
            {checklistItems.map((item) => (
              <View key={item.id} style={styles.checklistRow}>
                <Pressable
                  disabled={!editing || completed}
                  onPress={() =>
                    updateItem(item.id, { isCompleted: !item.isCompleted })
                  }
                  style={[
                    styles.itemCheckbox,
                    {
                      borderColor: item.isCompleted
                        ? noteColors.accent
                        : theme.muted,
                      backgroundColor: item.isCompleted
                        ? noteColors.accent
                        : "transparent",
                    },
                  ]}
                >
                  {item.isCompleted ? (
                    <Check size={14} color="#FFFFFF" strokeWidth={2.6} />
                  ) : null}
                </Pressable>
                {editing && !completed ? (
                  <TextInput
                    value={item.content}
                    onChangeText={(value) =>
                      setChecklistItems((items) =>
                        items.map((current) =>
                          current.id === item.id
                            ? { ...current, content: value }
                            : current,
                        ),
                      )
                    }
                    onBlur={() =>
                      updateItem(item.id, { content: item.content })
                    }
                    style={[styles.checklistInput, { color: theme.text }]}
                    placeholder="List item"
                    placeholderTextColor={theme.placeholder}
                  />
                ) : (
                  <Pressable
                    onPress={handleContentTap}
                    style={styles.checklistTextPressable}
                  >
                    <Text
                      style={[
                        styles.checklistText,
                        {
                          color: theme.text,
                          opacity: mutedContent,
                          textDecorationLine: item.isCompleted
                            ? "line-through"
                            : "none",
                        },
                      ]}
                    >
                      {item.content}
                    </Text>
                  </Pressable>
                )}
              </View>
            ))}
            {editing && !completed ? (
              <Pressable onPress={addItem} style={styles.addItemButton}>
                <Text
                  style={[styles.addItemText, { color: noteColors.accent }]}
                >
                  + Add item
                </Text>
              </Pressable>
            ) : null}
          </ScrollView>
        ) : (
          <View style={styles.bodyArea}>
            <View pointerEvents="none" style={styles.ruledLines}>
              {Array.from({ length: lineCount }, (_, index) => (
                <View
                  key={index}
                  style={[styles.ruledLine, { borderBottomColor: theme.line }]}
                />
              ))}
            </View>
            {editing && !completed ? (
              <TextInput
                key="note-body-editor"
                ref={bodyInputRef}
                accessibilityLabel="Note body"
                value={editorBody}
                onChangeText={(value) => {
                  setEditorBody(value);
                  setBody(value);
                  scheduleSave({ title, body: value });
                }}
                placeholder="Start writing…"
                placeholderTextColor={theme.placeholder}
                selectionColor={noteColors.accent}
                style={[styles.bodyInput, { color: theme.text }]}
                multiline
                textAlignVertical="top"
                scrollEnabled
                underlineColorAndroid="transparent"
              />
            ) : (
              <Pressable
                onPress={handleContentTap}
                style={StyleSheet.absoluteFill}
              >
                <Text
                  style={[
                    styles.bodyText,
                    { color: theme.text, opacity: mutedContent },
                  ]}
                >
                  {body || "Double-tap to edit"}
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </KeyboardAvoidingView>

      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setMenuVisible(false)}
          />
          <View style={[styles.menu, { backgroundColor: theme.menu }]}>
            {MENU_ACTIONS.map((action) => {
              const Icon = action.icon;
              const label =
                action.id === "check"
                  ? completed
                    ? "Uncheck"
                    : "Check"
                  : action.label;
              return (
                <Pressable
                  key={action.id}
                  onPress={() => handleMenuAction(action.id)}
                  style={({ pressed }) => [
                    styles.menuItem,
                    { opacity: pressed ? 0.58 : 1 },
                  ]}
                >
                  <Icon
                    size={18}
                    color={action.destructive ? theme.destructive : theme.text}
                    strokeWidth={1.8}
                  />
                  <Text
                    style={[
                      styles.menuLabel,
                      {
                        color: action.destructive
                          ? theme.destructive
                          : theme.text,
                      },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>

      <Modal
        visible={colorVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setColorVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setColorVisible(false)}
          />
          <View style={[styles.colorSheet, { backgroundColor: theme.menu }]}>
            <Text style={[styles.sheetTitle, { color: theme.text }]}>
              Note color
            </Text>
            <View style={styles.colorGrid}>
              {NOTE_COLORS.map((color) => {
                const colors = getNoteColors(
                  color.id,
                  isDark ? "dark" : "light",
                );
                return (
                  <Pressable
                    key={color.id}
                    onPress={() => handleColorChange(color.id)}
                    style={[
                      styles.colorChoice,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.accent,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.colorDot,
                        { backgroundColor: colors.accent },
                      ]}
                    />
                    <Text style={[styles.colorName, { color: theme.text }]}>
                      {color.id.charAt(0).toUpperCase() + color.id.slice(1)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loading: { flex: 1 },
  keyboardView: { flex: 1 },
  toolbar: {
    minHeight: 54,
    paddingHorizontal: 10,
    paddingBottom: 7,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  toolbarButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  toolbarTitlePressable: { flex: 1, minWidth: 0, justifyContent: "center" },
  toolbarTitle: { paddingHorizontal: 5, fontSize: 17, fontWeight: "600" },
  toolbarTitleInput: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 5,
    paddingVertical: 5,
    fontSize: 17,
    fontWeight: "600",
  },
  bodyArea: { flex: 1, position: "relative", overflow: "hidden" },
  ruledLines: { ...StyleSheet.absoluteFillObject, paddingTop: 5 },
  ruledLine: { height: 26, borderBottomWidth: StyleSheet.hairlineWidth },
  bodyInput: {
    flex: 1,
    paddingHorizontal: 19,
    paddingTop: 5,
    paddingBottom: 24,
    fontSize: 16,
    lineHeight: 26,
    textAlignVertical: "top",
    backgroundColor: "transparent",
  },
  bodyText: {
    minHeight: "100%",
    paddingHorizontal: 19,
    paddingTop: 5,
    paddingBottom: 24,
    fontSize: 16,
    lineHeight: 26,
  },
  emptyBodyHint: { position: "absolute", top: 9, left: 19, fontSize: 15 },
  checklistContent: { paddingHorizontal: 20, paddingTop: 15 },
  checklistRow: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  itemCheckbox: {
    width: 21,
    height: 21,
    borderWidth: 1.5,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  checklistInput: { flex: 1, minHeight: 42, paddingVertical: 7, fontSize: 16 },
  checklistTextPressable: { flex: 1, minHeight: 42, justifyContent: "center" },
  checklistText: { fontSize: 16, lineHeight: 23 },
  addItemButton: { paddingVertical: 13, paddingLeft: 33 },
  addItemText: { fontSize: 15, fontWeight: "600" },
  findBar: {
    minHeight: 44,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  findInput: { flex: 1, minHeight: 40, fontSize: 14 },
  findCount: { fontSize: 11 },
  closeFind: { fontSize: 13, fontWeight: "600" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15,16,13,0.25)",
    justifyContent: "flex-start",
    alignItems: "flex-end",
    paddingTop: 62,
    paddingRight: 10,
  },
  menu: {
    width: 205,
    paddingVertical: 7,
    borderRadius: 24,
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 7 },
    elevation: 8,
  },
  menuItem: {
    minHeight: 43,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },
  menuLabel: { fontSize: 14, fontWeight: "500" },
  colorSheet: { width: "100%", padding: 19, borderRadius: 28 },
  sheetTitle: { fontSize: 17, fontWeight: "700", marginBottom: 16 },
  colorGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  colorChoice: {
    width: "48%",
    minHeight: 50,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  colorDot: { width: 15, height: 15, borderRadius: 8 },
  colorName: { fontSize: 13, fontWeight: "600" },
});
