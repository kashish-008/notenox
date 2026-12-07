import { useCallback, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme
} from "react-native";
import { Search as SearchIcon } from "lucide-react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createTextNote, listNotes } from "../src/features/notes/noteRepository.js";
import { NotesHeader, GlassBottomBar } from "../src/components/navigation/NotesNavigation.js";

const THEMES = {
  light: {
    mode: "light",
    background: "#F4F3EF",
    text: "#242520",
    secondaryText: "#85867E",
    mutedIcon: "#777970",
    icon: "#34362F",
    activeIcon: "#242520",
    glassTintColor: "#F8F7F2",
    glassOpacity: 0.1,
    headerGlassSurface: "rgba(247,246,241,0.88)",
    menuGlassSurface: "rgba(250,249,245,0.94)",
    menuBackground: "rgba(250,249,245,0.96)",
    menuBorder: "rgba(255,255,255,0.86)",
    glassSurface: "rgba(248,247,242,0.78)",
    glassBorder: "rgba(255,255,255,0.78)",
    controlBackground: "rgba(255,255,255,0.36)",
    controlBorder: "rgba(255,255,255,0.68)",
    controlPressed: "rgba(130,132,119,0.14)",
    activeTabBackground: "rgba(255,255,255,0.64)",
    createButton: "#292B25",
    createButtonIcon: "#FFFFFF",
    hairline: "rgba(77,78,68,0.10)"
  },
  dark: {
    mode: "dark",
    background: "#151613",
    text: "#F1F0E9",
    secondaryText: "#A4A59C",
    mutedIcon: "#A4A59C",
    icon: "#F1F0E9",
    activeIcon: "#F1F0E9",
    glassTintColor: "#34372F",
    glassOpacity: 0.14,
    headerGlassSurface: "rgba(25,26,22,0.9)",
    menuGlassSurface: "rgba(37,39,33,0.95)",
    menuBackground: "rgba(37,39,33,0.97)",
    menuBorder: "rgba(255,255,255,0.14)",
    glassSurface: "rgba(39,41,35,0.9)",
    glassBorder: "rgba(255,255,255,0.18)",
    controlBackground: "rgba(255,255,255,0.08)",
    controlBorder: "rgba(255,255,255,0.12)",
    controlPressed: "rgba(255,255,255,0.12)",
    activeTabBackground: "rgba(255,255,255,0.12)",
    createButton: "#F1F0E9",
    createButtonIcon: "#22231F",
    hairline: "rgba(255,255,255,0.10)"
  }
};

function formatNoteDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const MENU_MESSAGES = {
  sort: ["Sort notes", "Sorting options will be added in the next step."],
  select: ["Select notes", "Note selection will be added when we build note actions."],
  trash: ["Trash", "Your recoverable deleted notes screen is a later step."],
  settings: ["Settings", "We'll build the appearance and account settings separately."]
};

export default function NotesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [activeTab, setActiveTab] = useState("notes");
  const [searchQuery, setSearchQuery] = useState("");
  const [notes, setNotes] = useState([]);

  useFocusEffect(useCallback(() => {
    let isActive = true;
    listNotes()
      .then((items) => {
        if (isActive) setNotes(items);
      })
      .catch(() => {
        if (isActive) Alert.alert("Couldn't load notes", "Your local notes could not be loaded. Please try again.");
      });
    return () => {
      isActive = false;
    };
  }, []));

  const theme = systemScheme === "dark" ? THEMES.dark : THEMES.light;
  const title = activeTab === "notes" ? "Notes" : "Search";

  const handleMenuAction = useCallback((action) => {
    const message = MENU_MESSAGES[action];
    if (message) Alert.alert(message[0], message[1]);
  }, []);

  const handleCreateNote = useCallback(async () => {
    try {
      const noteId = await createTextNote({ body: "" });
      router.push({ pathname: "/note/[id]", params: { id: noteId } });
    } catch {
      Alert.alert("Couldn't create note", "The note could not be created on this device. Please try again.");
    }
  }, [router]);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar
        barStyle={theme.mode === "dark" ? "light-content" : "dark-content"}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 88,
            paddingBottom: Math.max(insets.bottom, 12) + 112,
            paddingHorizontal: 24
          }
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {activeTab === "notes" ? (
          notes.length ? (
            <View style={styles.noteList}>
              {notes.map((note) => (
                <Pressable
                  key={note.id}
                  accessibilityRole="button"
                  accessibilityLabel={note.title || "Untitled note"}
                  onPress={() => router.push({ pathname: "/note/[id]", params: { id: note.id } })}
                  style={({ pressed }) => [styles.noteRow, { opacity: pressed ? 0.62 : 1 }]}
                >
                  <View style={styles.noteRowContent}>
                    <Text numberOfLines={1} style={[styles.noteTitle, { color: theme.text }]}>
                      {note.title || "Untitled note"}
                    </Text>
                    <Text numberOfLines={2} style={[styles.notePreview, { color: theme.secondaryText }]}>
                      {note.body || (note.type === "checklist" ? "Checklist" : "No additional text")}
                    </Text>
                  </View>
                  <Text style={[styles.noteDate, { color: theme.secondaryText }]}>
                    {formatNoteDate(note.updatedAt)}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <View
                style={[
                  styles.emptyIcon,
                  { backgroundColor: theme.glassSurface, borderColor: theme.glassBorder }
                ]}
              >
                <Text style={[styles.emptyGlyph, { color: theme.secondaryText }]}>✳</Text>
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                A little room to think.
              </Text>
              <Text style={[styles.emptyDescription, { color: theme.secondaryText }]}>
                Your notes will live here. Start with one thought, a list, or anything worth keeping.
              </Text>
            </View>
          )
        ) : (
          <View style={styles.searchContent}>
            <Text style={[styles.searchHeading, { color: theme.text }]}>
              Find a note
            </Text>
            <Text style={[styles.searchDescription, { color: theme.secondaryText }]}>
              Search your titles, writing, and checklists.
            </Text>
            <View
              style={[
                styles.searchField,
                {
                  backgroundColor: theme.glassSurface,
                  borderColor: theme.glassBorder
                }
              ]}
            >
              <SearchIcon size={19} color={theme.mutedIcon} strokeWidth={1.8} />
              <TextInput
                accessibilityLabel="Search notes"
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search notes"
                placeholderTextColor={theme.secondaryText}
                selectionColor={theme.text}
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
        title={title}
        topInset={insets.top}
        theme={theme}
        onMenuAction={handleMenuAction}
      />

      <GlassBottomBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onCreateNote={handleCreateNote}
        bottomInset={insets.bottom}
        theme={theme}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1
  },
  scrollContent: {
    flexGrow: 1
  },
  noteList: {
    paddingTop: 4
  },
  noteRow: {
    minHeight: 82,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(120,120,110,0.18)"
  },
  noteRowContent: {
    flex: 1,
    paddingRight: 16
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: -0.2
  },
  notePreview: {
    marginTop: 5,
    fontSize: 13,
    lineHeight: 18
  },
  noteDate: {
    fontSize: 11,
    alignSelf: "flex-start",
    paddingTop: 3
  },
  emptyState: {
    flex: 1,
    minHeight: 430,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12
  },
  emptyIcon: {
    width: 66,
    height: 66,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24
  },
  emptyGlyph: {
    fontSize: 29,
    fontWeight: "300"
  },
  emptyTitle: {
    fontSize: 21,
    lineHeight: 28,
    fontWeight: "600",
    letterSpacing: -0.45,
    textAlign: "center"
  },
  emptyDescription: {
    maxWidth: 290,
    marginTop: 9,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center"
  },
  searchContent: {
    paddingTop: 12
  },
  searchHeading: {
    fontSize: 25,
    fontWeight: "600",
    letterSpacing: -0.6
  },
  searchDescription: {
    marginTop: 7,
    fontSize: 14,
    lineHeight: 21
  },
  searchField: {
    minHeight: 52,
    marginTop: 24,
    paddingHorizontal: 15,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center"
  },
  searchInput: {
    flex: 1,
    minHeight: 50,
    fontSize: 15
  },
  searchHint: {
    marginTop: 14,
    fontSize: 12,
    lineHeight: 18
  }
});
