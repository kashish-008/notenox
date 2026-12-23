import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Archive } from "lucide-react-native";
import { listAllNotes } from "../src/features/notes/noteRepository.js";
import { PageHeader } from "../src/components/navigation/PageHeader.js";
import { useAppTheme } from "../src/theme/ThemeProvider.js";
import { getNoteColors } from "../src/theme/tokens.js";

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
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

export default function AllNotesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const [notes, setNotes] = useState([]);

  const refresh = useCallback(async () => {
    try {
      setNotes(await listAllNotes());
    } catch {
      Alert.alert("Couldn't load notes", "All notes could not be loaded from this device.");
    }
  }, []);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={theme.mode === "dark" ? "light-content" : "dark-content"} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 8, paddingBottom: Math.max(insets.bottom, 12) + 24 }}
        showsVerticalScrollIndicator={false}>
        <PageHeader title="All Notes" theme={theme} onBack={() => router.back()} />
        {notes.length ? (
          <View style={styles.noteList}>
            {notes.map(note => {
              const colors = getNoteColors(note.color, theme.mode);
              const archived = Boolean(note.archivedAt);
              return (
                <View key={note.id} style={[styles.noteRow, { backgroundColor: colors.surface, borderColor: "rgba(70,70,60,0.08)" }]}>
                  <View style={[styles.colorStrip, { backgroundColor: colors.accent }]} />
                  <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/note/[id]", params: { id: note.id } })} style={styles.noteRowContent}>
                    {archived ? <Archive size={16} color={theme.secondaryText} strokeWidth={1.8} /> : null}
                    <Text numberOfLines={1} style={[styles.noteTitle, styles.listNoteTitle, { color: theme.text, textDecorationLine: note.isCompleted ? "line-through" : "none", opacity: note.isCompleted ? 0.55 : 1 }]}>{note.title || "Untitled note"}</Text>
                  </Pressable>
                  <Text style={[styles.noteDate, styles.listNoteDate, { color: theme.secondaryText }]}>{formatDate(archived ? note.archivedAt : note.updatedAt)}</Text>
                </View>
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  noteList: { paddingTop: 0, marginHorizontal: -4 },
  noteRow: {
    minHeight: 64,
    marginBottom: 4,
    borderRadius: 2,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "stretch",
    borderWidth: 1.5,
  },
  colorStrip: { width: 4, flexShrink: 0 },
  noteRowContent: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  noteTitle: { fontSize: 16, fontWeight: "500", letterSpacing: -0.2 },
  listNoteTitle: { flex: 1, minWidth: 0, fontSize: 20 },
  noteDate: {
    fontSize: 12,
    flexShrink: 0,
    alignSelf: "center",
    paddingRight: 14,
    paddingLeft: 6,
  },
  listNoteDate: { fontSize: 14 },
  empty: { minHeight: 320, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  emptyTitle: { marginTop: 14, fontSize: 17, fontWeight: "600" },
  emptyText: { marginTop: 7, fontSize: 13, lineHeight: 19, textAlign: "center" }
});
