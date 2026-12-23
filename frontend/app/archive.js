import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Archive, RotateCcw, Trash2 } from "lucide-react-native";
import { deleteNote, listArchive, unarchiveNote } from "../src/features/notes/noteRepository.js";
import { PageHeader } from "../src/components/navigation/PageHeader.js";
import { useAppTheme } from "../src/theme/ThemeProvider.js";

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
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 18, paddingBottom: Math.max(insets.bottom, 20) + 24 }}
        showsVerticalScrollIndicator={false}>
        <PageHeader title="Archive" theme={theme} onBack={() => router.back()} />
        {notes.length ? notes.map(note => (
          <View key={note.id} style={[styles.noteRow, { backgroundColor: theme.surface, borderColor: theme.hairline }]}>
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/note/[id]", params: { id: note.id } })} style={styles.noteCopy}>
              <Text numberOfLines={1} style={[styles.noteTitle, { color: theme.text }]}>{note.title || "Untitled note"}</Text>
              <Text style={[styles.noteDate, { color: theme.secondaryText }]}>Archived {new Date(note.archivedAt).toLocaleDateString()}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Restore note to Notes" onPress={() => handleRestore(note.id)} style={styles.action}>
              <RotateCcw size={18} color={theme.icon} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Move note to Trash" onPress={() => handleDelete(note.id)} style={styles.action}>
              <Trash2 size={18} color={theme.secondaryText} />
            </Pressable>
          </View>
        )) : (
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
  noteRow: { minHeight: 68, marginTop: 10, paddingLeft: 14, flexDirection: "row", alignItems: "center", borderRadius: 15, borderWidth: StyleSheet.hairlineWidth },
  noteCopy: { flex: 1, paddingVertical: 12 },
  noteTitle: { fontSize: 14, fontWeight: "600" },
  noteDate: { marginTop: 4, fontSize: 11 },
  action: { width: 42, height: 48, alignItems: "center", justifyContent: "center" },
  empty: { minHeight: 340, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  emptyTitle: { marginTop: 14, fontSize: 17, fontWeight: "600" },
  emptyText: { marginTop: 7, fontSize: 13, lineHeight: 19, textAlign: "center" }
});
