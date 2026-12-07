import { useCallback, useState } from "react";
import {
  Alert, Pressable, ScrollView, StatusBar, StyleSheet, Text,
  TextInput, View, useColorScheme
} from "react-native";
import { Search as SearchIcon } from "lucide-react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createTextNote, listNotes } from "../src/features/notes/noteRepository.js";
import { getAppSetting, setAppSetting } from "../src/features/settings/appSettingsRepository.js";
import { getNoteColors, getRandomNoteColor, APP_THEMES } from "../src/theme/tokens.js";
import { NotesHeader, GlassBottomBar } from "../src/components/navigation/NotesNavigation.js";

const SORT_LABELS = {
  recent: "Recently modified",
  created: "Recently created",
  oldestModified: "Oldest modified",
  oldestCreated: "Oldest created",
  alphabetical: "Title A–Z"
};

export function formatNoteDate(value, now = new Date()) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const sameDay = date.getFullYear() === now.getFullYear()
    && date.getMonth() === now.getMonth()
    && date.getDate() === now.getDate();
  if (sameDay) return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  }
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export default function NotesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [activeTab, setActiveTab] = useState("notes");
  const [searchQuery, setSearchQuery] = useState("");
  const [notes, setNotes] = useState([]);
  const [viewMode, setViewMode] = useState("list");
  const [sortBy, setSortBy] = useState("recent");

  const theme = systemScheme === "dark" ? APP_THEMES.dark : APP_THEMES.light;
  const title = activeTab === "notes" ? "Notes" : "Search";

  const refreshNotes = useCallback(async (sort = sortBy) => {
    const items = await listNotes({ sortBy: sort });
    setNotes(items);
  }, [sortBy]);

  useFocusEffect(useCallback(() => {
    let active = true;
    (async () => {
      try {
        const [savedView, savedSort] = await Promise.all([
          getAppSetting("notes.viewMode", "list"),
          getAppSetting("notes.sortBy", "recent")
        ]);
        const validView = savedView === "grid" ? "grid" : "list";
        const validSort = Object.hasOwn(SORT_LABELS, savedSort) ? savedSort : "recent";
        if (!active) return;
        setViewMode(validView);
        setSortBy(validSort);
        const items = await listNotes({ sortBy: validSort });
        if (active) setNotes(items);
      } catch {
        if (active) Alert.alert("Couldn't load notes", "Your local notes could not be loaded. Please try again.");
      }
    })();
    return () => { active = false; };
  }, []));

  const handleMenuAction = useCallback(async (action, value) => {
    try {
      if (action === "view") {
        await setAppSetting("notes.viewMode", value);
        setViewMode(value);
      } else if (action === "sort") {
        await setAppSetting("notes.sortBy", value);
        setSortBy(value);
        await refreshNotes(value);
      } else if (action === "sync") {
        Alert.alert("Connect an account", "Google account linking and cloud sync are coming in a future update. Your notes remain saved on this device.");
      } else if (action === "settings") {
        Alert.alert("Settings", "The separate Settings screen will be added in a later step.");
      }
    } catch {
      Alert.alert("Couldn't save preference", "Your preference could not be saved. Please try again.");
    }
  }, [refreshNotes]);

  const handleCreateNote = useCallback(async () => {
    try {
      const noteId = await createTextNote({ body: "", color: getRandomNoteColor() });
      router.push({ pathname: "/note/[id]", params: { id: noteId } });
    } catch {
      Alert.alert("Couldn't create note", "The note could not be created on this device. Please try again.");
    }
  }, [router]);

  const openNote = noteId => router.push({ pathname: "/note/[id]", params: { id: noteId } });

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={theme.mode === "dark" ? "light-content" : "dark-content"} />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 82, paddingBottom: Math.max(insets.bottom, 12) + 112, paddingHorizontal: 20 }
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {activeTab === "notes" ? (
          notes.length ? (
            <View style={viewMode === "grid" ? styles.noteGrid : styles.noteList}>
              {notes.map(note => (
                <Pressable
                  key={note.id}
                  accessibilityRole="button"
                  accessibilityLabel={note.title || "Untitled note"}
                  onPress={() => openNote(note.id)}
                  style={({ pressed }) => {
                    const colors = getNoteColors(note.color, theme.mode);
                    return [
                      viewMode === "grid" ? styles.gridNote : styles.noteRow,
                      { backgroundColor: colors.surface, opacity: pressed ? 0.78 : 1 }
                    ];
                  }}
                >
                  <View style={[styles.noteColorStrip, {
                    backgroundColor: getNoteColors(note.color, theme.mode).accent,
                    width: viewMode === "grid" ? "100%" : 5,
                    height: viewMode === "grid" ? 5 : "100%",
                    borderRadius: viewMode === "grid" ? 0 : 5
                  }]} />
                  <View style={viewMode === "grid" ? styles.gridNoteContent : styles.noteRowContent}>
                    <Text numberOfLines={viewMode === "grid" ? 3 : 1} style={[styles.noteTitle, { color: theme.text }]}>
                      {note.title || "Untitled note"}
                    </Text>
                  </View>
                  <Text style={[styles.noteDate, viewMode === "grid" && styles.gridNoteDate, { color: theme.secondaryText }]}>
                    {formatNoteDate(note.updatedAt)}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <View style={[styles.emptyIcon, { backgroundColor: theme.glassSurface, borderColor: theme.glassBorder }]}>
                <Text style={[styles.emptyGlyph, { color: theme.secondaryText }]}>✳</Text>
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>A little room to think.</Text>
              <Text style={[styles.emptyDescription, { color: theme.secondaryText }]}>
                Your notes will live here. Start with one thought, a list, or anything worth keeping.
              </Text>
            </View>
          )
        ) : (
          <View style={styles.searchContent}>
            <Text style={[styles.searchHeading, { color: theme.text }]}>Find a note</Text>
            <Text style={[styles.searchDescription, { color: theme.secondaryText }]}>
              Search your titles, writing, and checklists.
            </Text>
            <View style={[styles.searchField, { backgroundColor: theme.surface, borderColor: theme.glassBorder }]}>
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

      <NotesHeader topInset={insets.top} theme={theme} onMenuAction={handleMenuAction} viewMode={viewMode} sortBy={sortBy} />
      <GlassBottomBar activeTab={activeTab} onTabChange={setActiveTab} onCreateNote={handleCreateNote} bottomInset={insets.bottom} theme={theme} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  noteList: { paddingTop: 4 },
  noteRow: {
    minHeight: 72, marginBottom: 10, borderRadius: 14, overflow: "hidden",
    flexDirection: "row", alignItems: "stretch",
    borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(70,70,60,0.08)"
  },
  noteGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, paddingTop: 4 },
  gridNote: {
    width: "47%", minHeight: 116, borderRadius: 14, overflow: "hidden",
    paddingBottom: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(70,70,60,0.08)"
  },
  noteColorStrip: { flexShrink: 0 },
  gridNoteContent: { flex: 1, paddingHorizontal: 12, paddingTop: 12 },
  gridNoteDate: { alignSelf: "flex-start", marginTop: 12, paddingHorizontal: 12 },
  noteRowContent: { flex: 1, minWidth: 0, paddingHorizontal: 13, paddingVertical: 14, justifyContent: "center" },
  noteTitle: { fontSize: 15, fontWeight: "600", letterSpacing: -0.2 },
  noteDate: { fontSize: 12, flexShrink: 0, alignSelf: "center", paddingRight: 14 },
  emptyState: { flex: 1, minHeight: 430, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  emptyIcon: { width: 66, height: 66, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: "center", justifyContent: "center", marginBottom: 24 },
  emptyGlyph: { fontSize: 29, fontWeight: "300" },
  emptyTitle: { fontSize: 21, lineHeight: 28, fontWeight: "600", letterSpacing: -0.45, textAlign: "center" },
  emptyDescription: { maxWidth: 290, marginTop: 9, fontSize: 14, lineHeight: 21, textAlign: "center" },
  searchContent: { paddingTop: 12 },
  searchHeading: { fontSize: 25, fontWeight: "600", letterSpacing: -0.6 },
  searchDescription: { marginTop: 7, fontSize: 14, lineHeight: 21 },
  searchField: { minHeight: 52, marginTop: 24, paddingHorizontal: 15, borderRadius: 17, borderWidth: StyleSheet.hairlineWidth, flexDirection: "row", alignItems: "center" },
  searchInput: { flex: 1, minHeight: 50, fontSize: 15 },
  searchHint: { marginTop: 14, fontSize: 12, lineHeight: 18 }
});
