import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Archive, RotateCcw } from "lucide-react-native";
import { listAllNotes, unarchiveNote } from "../src/features/notes/noteRepository.js";
import { PageHeader } from "../src/components/navigation/PageHeader.js";
import { useAppTheme } from "../src/theme/ThemeProvider.js";
import { getNoteColors } from "../src/theme/tokens.js";

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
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

  const restoreArchivedNote = (id) => {
    Alert.alert("Restore note?", "This note will return to your main Notes list.", [
      { text: "Cancel", style: "cancel" },
      { text: "Restore", onPress: async () => {
        try { await unarchiveNote(id); await refresh(); }
        catch { Alert.alert("Couldn't restore note", "Please try again."); }
      } }
    ]);
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={theme.mode === "dark" ? "light-content" : "dark-content"} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 18, paddingBottom: Math.max(insets.bottom, 20) + 24 }}
        showsVerticalScrollIndicator={false}>
        <PageHeader title="All Notes" theme={theme} onBack={() => router.back()} />
        {notes.length ? (
          <View style={styles.noteList}>
            {notes.map(note => {
              const colors = getNoteColors(note.color, theme.mode);
              const archived = Boolean(note.archivedAt);
              return (
                <View key={note.id} style={[styles.noteRow, { backgroundColor: colors.surface, borderColor: theme.hairline }]}>
                  <View style={[styles.colorStrip, { backgroundColor: colors.accent }]} />
                  <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/note/[id]", params: { id: note.id } })} style={styles.noteCopy}>
                    <Text numberOfLines={1} style={[styles.noteTitle, { color: theme.text, textDecorationLine: note.isCompleted ? "line-through" : "none", opacity: note.isCompleted ? 0.55 : 1 }]}>{note.title || "Untitled note"}</Text>
                    <View style={styles.noteMeta}>
                      {archived ? <Text style={[styles.status, { color: theme.secondaryText }]}>Archived</Text> : null}
                      <Text style={[styles.noteDate, { color: theme.secondaryText }]}>{formatDate(note.updatedAt)}</Text>
                    </View>
                  </Pressable>
                  {archived ? (
                    <Pressable accessibilityRole="button" accessibilityLabel="Restore archived note" onPress={() => restoreArchivedNote(note.id)} style={styles.restoreButton}>
                      <RotateCcw size={17} color={theme.icon} strokeWidth={1.8} />
                    </Pressable>
                  ) : null}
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
  noteList: { marginTop: 12, gap: 7 },
  noteRow: { minHeight: 66, flexDirection: "row", alignItems: "stretch", borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, overflow: "hidden" },
  colorStrip: { width: 4 },
  noteCopy: { flex: 1, justifyContent: "center", paddingHorizontal: 12, paddingVertical: 11 },
  noteTitle: { fontSize: 15, fontWeight: "600" },
  noteMeta: { flexDirection: "row", alignItems: "center", gap: 9, marginTop: 5 },
  status: { fontSize: 10, fontWeight: "600" },
  noteDate: { fontSize: 11 },
  restoreButton: { width: 44, alignItems: "center", justifyContent: "center" },
  empty: { minHeight: 320, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  emptyTitle: { marginTop: 14, fontSize: 17, fontWeight: "600" },
  emptyText: { marginTop: 7, fontSize: 13, lineHeight: 19, textAlign: "center" }
});
