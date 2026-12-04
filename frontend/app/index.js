import { useCallback, useRef, useState } from "react";
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme
} from "react-native";
import { BlurTargetView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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
    blurTint: "light",
    headerTint: "rgba(247,246,241,0.42)",
    glassTint: "rgba(248,247,242,0.20)",
    glassSurface: "rgba(255,255,255,0.34)",
    glassBorder: "rgba(255,255,255,0.72)",
    menuBackground: "rgba(250,249,245,0.96)",
    menuBorder: "rgba(255,255,255,0.86)",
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
    blurTint: "dark",
    headerTint: "rgba(25,26,22,0.46)",
    glassTint: "rgba(27,29,25,0.30)",
    glassSurface: "rgba(47,49,43,0.56)",
    glassBorder: "rgba(255,255,255,0.15)",
    menuBackground: "rgba(37,39,33,0.97)",
    menuBorder: "rgba(255,255,255,0.14)",
    controlBackground: "rgba(255,255,255,0.08)",
    controlBorder: "rgba(255,255,255,0.12)",
    controlPressed: "rgba(255,255,255,0.12)",
    activeTabBackground: "rgba(255,255,255,0.12)",
    createButton: "#F1F0E9",
    createButtonIcon: "#22231F",
    hairline: "rgba(255,255,255,0.10)"
  }
};

const MENU_MESSAGES = {
  sort: ["Sort notes", "Sorting options will be added in the next step."],
  select: ["Select notes", "Note selection will be added when we build note actions."],
  trash: ["Trash", "Your recoverable deleted notes screen is a later step."],
  settings: ["Settings", "We'll build the appearance and account settings separately."]
};

export default function NotesScreen() {
  const insets = useSafeAreaInsets();
  const systemScheme = useColorScheme();
  const blurTarget = useRef(null);
  const [activeTab, setActiveTab] = useState("notes");
  const [searchQuery, setSearchQuery] = useState("");

  const theme = systemScheme === "dark" ? THEMES.dark : THEMES.light;
  const title = activeTab === "notes" ? "Notes" : "Search";

  const handleMenuAction = useCallback((action) => {
    const message = MENU_MESSAGES[action];
    if (message) Alert.alert(message[0], message[1]);
  }, []);

  const handleCreateNote = useCallback(() => {
    Alert.alert("New note", "We'll build the note editor next. Your existing notes and local database are untouched.");
  }, []);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar
        barStyle={theme.mode === "dark" ? "light-content" : "dark-content"}
        backgroundColor="transparent"
        translucent
      />

      <BlurTargetView ref={blurTarget} style={styles.blurTarget}>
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
                <Text style={[styles.searchGlyph, { color: theme.mutedIcon }]}>⌕</Text>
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
      </BlurTargetView>

      <NotesHeader
        title={title}
        topInset={insets.top}
        theme={theme}
        blurTarget={blurTarget}
        onMenuAction={handleMenuAction}
      />

      <GlassBottomBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onCreateNote={handleCreateNote}
        bottomInset={insets.bottom}
        theme={theme}
        blurTarget={blurTarget}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1
  },
  blurTarget: {
    ...StyleSheet.absoluteFillObject
  },
  scrollContent: {
    flexGrow: 1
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
  searchGlyph: {
    fontSize: 26,
    lineHeight: 30,
    marginRight: 10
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
