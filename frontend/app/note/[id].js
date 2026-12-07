import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft } from "lucide-react-native";
import { getNoteById, updateNote } from "../../src/features/notes/noteRepository.js";

export default function NoteEditorScreen() {
  const params = useLocalSearchParams();
  const noteId = Array.isArray(params.id) ? params.id[0] : params.id;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === "dark";
  const theme = isDark
    ? {
        background: "#151613",
        text: "#F1F0E9",
        muted: "#A4A59C",
        divider: "rgba(255,255,255,0.10)",
        placeholder: "#777970"
      }
    : {
        background: "#F4F3EF",
        text: "#242520",
        muted: "#85867E",
        divider: "rgba(77,78,68,0.14)",
        placeholder: "#999A92"
      };

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState("Saved");
  const timerRef = useRef(null);
  const saveQueueRef = useRef(Promise.resolve());
  const latestDraftRef = useRef({ title: "", body: "" });
  const lastSavedRef = useRef({ title: null, body: null });
  const mountedRef = useRef(true);
  const loadedRef = useRef(false);

  useEffect(() => {
    let active = true;

    getNoteById(noteId)
      .then((note) => {
        if (!active) return;
        if (!note || note.deletedAt) {
          Alert.alert("Note unavailable", "This note could not be found.");
          router.back();
          return;
        }

        const draft = { title: note.title || "", body: note.body || "" };
        setTitle(draft.title);
        setBody(draft.body);
        latestDraftRef.current = draft;
        lastSavedRef.current = draft;
        loadedRef.current = true;
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          Alert.alert("Couldn't open note", "The note could not be opened from local storage.");
          router.back();
        }
      });

    return () => {
      active = false;
    };
  }, [noteId, router]);

  const persistDraft = useCallback((draft) => {
    if (!loadedRef.current) return Promise.resolve();
    if (
      draft.title === lastSavedRef.current.title &&
      draft.body === lastSavedRef.current.body
    ) {
      return saveQueueRef.current;
    }

    setSaveStatus("Saving");
    const write = saveQueueRef.current.catch(() => undefined).then(async () => {
      await updateNote(noteId, {
        title: draft.title,
        body: draft.body
      });
      lastSavedRef.current = draft;
      if (
        mountedRef.current &&
        latestDraftRef.current.title === draft.title &&
        latestDraftRef.current.body === draft.body
      ) {
        setSaveStatus("Saved");
      }
    });

    saveQueueRef.current = write;
    write.catch(() => {
      if (mountedRef.current) setSaveStatus("Couldn't save");
    });
    return write;
  }, [noteId]);

  const scheduleSave = useCallback((draft) => {
    latestDraftRef.current = draft;
    setSaveStatus("Unsaved");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      persistDraft(draft).catch(() => undefined);
    }, 450);
  }, [persistDraft]);

  const handleBack = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    try {
      await persistDraft(latestDraftRef.current);
      router.back();
    } catch {
      Alert.alert(
        "Changes not saved",
        "Your latest changes could not be saved locally. Stay on this note and try again."
      );
    }
  }, [persistDraft, router]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
        if (loadedRef.current) {
          persistDraft(latestDraftRef.current).catch(() => undefined);
        }
      }
    };
  }, [persistDraft]);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: theme.divider }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to notes"
            disabled={loading}
            onPress={handleBack}
            hitSlop={10}
            style={styles.backButton}
          >
            <ArrowLeft size={22} color={theme.text} strokeWidth={1.9} />
          </Pressable>
          <Text style={[styles.saveStatus, { color: theme.muted }]}>{saveStatus}</Text>
        </View>

        <View style={[styles.editor, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <TextInput
            accessibilityLabel="Note title"
            value={title}
            onChangeText={(value) => {
              setTitle(value);
              scheduleSave({ title: value, body });
            }}
            editable={!loading}
            placeholder="Title"
            placeholderTextColor={theme.placeholder}
            selectionColor={theme.text}
            style={[styles.titleInput, { color: theme.text }]}
            returnKeyType="next"
            blurOnSubmit={false}
          />
          <TextInput
            accessibilityLabel="Note body"
            value={body}
            onChangeText={(value) => {
              setBody(value);
              scheduleSave({ title, body: value });
            }}
            editable={!loading}
            placeholder="Start writing…"
            placeholderTextColor={theme.placeholder}
            selectionColor={theme.text}
            style={[styles.bodyInput, { color: theme.text }]}
            multiline
            textAlignVertical="top"
            scrollEnabled
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1
  },
  keyboardView: {
    flex: 1
  },
  header: {
    minHeight: 54,
    paddingHorizontal: 20,
    paddingBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "flex-start",
    justifyContent: "center"
  },
  saveStatus: {
    fontSize: 12,
    fontWeight: "500"
  },
  editor: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24
  },
  titleInput: {
    minHeight: 42,
    paddingVertical: 4,
    fontSize: 25,
    lineHeight: 32,
    fontWeight: "600",
    letterSpacing: -0.55
  },
  bodyInput: {
    flex: 1,
    marginTop: 14,
    paddingTop: 4,
    paddingBottom: 20,
    fontSize: 16,
    lineHeight: 25,
    textAlignVertical: "top"
  }
});
