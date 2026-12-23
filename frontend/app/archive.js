import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Archive, RotateCcw, Trash2 } from "lucide-react-native";
import { deleteNote, listArchive, unarchiveNote } from "../src/features/notes/noteRepository.js";
import { PageHeader } from "../src/components/navigation/PageHeader.js";
import { useAppTheme } from "../src/theme/ThemeProvider.js";
import { getNoteColors } from "../src/theme/tokens.js";

export default function ArchiveScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const [notes, setNotes] = useState([]);

  const refresh = useCallback(async () => {
    try { setNotes(await listArchive()); }
    catch { Alert.alert("Couldn't load Archive", "Archived notes could not be loaded from this device."); }
  }, []);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const handleRestore = (id) => {
    Alert.alert("Move to Notes?", "This note will return to your main notes list.", [
      { text: "Cancel", style: "cancel" },
      { text: "Restore", onPress: async () => {
        try { await unarchiveNote(id); await refresh(); }
        catch { Alert.alert("Couldn't restore note", "Please try again."); }
      } }
    ]);
  };

  const handleDelete = (id) => {
    Alert.alert("Move to Trash?", "You can recover this note from Trash later.", [
      { text: "Cancel", style: "cancel" },
      { text: "Move to Trash", style: "destructive", onPress: async () => {
        try { await deleteNote(id); await refresh(); }
        catch { Alert.alert("Couldn't move note", "Please try again."); }
      } }
    ]);
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={theme.mode === "dark" ? "light-content" : "dark-content"} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 8, paddingBottom: Math.max(insets.bottom, 12) + 24 }}
        showsVerticalScrollIndicator={false}>
        <PageHeader title="Archive" theme={theme} onBack={() => router.back()} />
        {notes.length ? (
          <View style={styles.noteList}>
            {notes.map(note => {
              const colors = getNoteColors(note.color, theme.mode);
              const archivedDate = note.archivedAt
                ? new Date(note.archivedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
                : "";
              return (
                <View key={note.id} style={[styles.noteRow, { backgroundColor: colors.surface, borderColor: "rgba(70,70,60,0.08)" }]}>
                  <View style={[styles.colorStrip, { backgroundColor: colors.accent }]} />
                  <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/note/[id]", params: { id: note.id } })} style={styles.noteCopy}>
                    <Text numberOfLines={1} style={[styles.noteTitle, { color: theme.text }]}>{note.title || "Untitled note"}</Text>
                  </Pressable>
                  <View style={styles.actions}>
                    <Text style={[styles.noteDate, { color: theme.secondaryText }]}>Archived · {archivedDate}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel="Restore note to Notes" onPress={() => handleRestore(note.id)} style={styles.action}>
                      <RotateCcw size={17} color={theme.icon} strokeWidth={1.8} />
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel="Move note to Trash" onPress={() => handleDelete(note.id)} style={styles.action}>
                      <Trash2 size={16} color={theme.secondaryText} strokeWidth={1.8} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={styles.empty}>
            <Archive size={28} color={theme.secondaryText} strokeWidth={1.6} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>Archive is empty</Text>
            <Text style={[styles.emptyText, { color: theme.secondaryText }]}>Notes you archive will be kept here until you restore or delete them.</Text>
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
  noteCopy: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 13,
    paddingVertical: 12,
    justifyContent: "center",
  },
  noteTitle: { fontSize: 20, fontWeight: "500", letterSpacing: -0.2 },
  actions: { flexDirection: "row", alignItems: "center", paddingRight: 4 },
  noteDate: { fontSize: 11, flexShrink: 0, paddingRight: 5 },
  action: { width: 34, height: 48, alignItems: "center", justifyContent: "center" },
  empty: { minHeight: 340, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  emptyTitle: { marginTop: 14, fontSize: 17, fontWeight: "600" },
  emptyText: { marginTop: 7, fontSize: 13, lineHeight: 19, textAlign: "center" }
});
