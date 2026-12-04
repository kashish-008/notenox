import { StyleSheet, Text, View } from "react-native";

export default function NotesScreen() {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Notes</Text>
      <View style={styles.emptyState}>
        <Text style={styles.emptyTitle}>Your notes will appear here</Text>
        <Text style={styles.emptyDescription}>Your notes will be stored on this device and available offline.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F7F6F2", paddingHorizontal: 24, paddingTop: 72 },
  title: { color: "#20211F", fontSize: 30, fontWeight: "700", letterSpacing: -0.8 },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: 72 },
  emptyTitle: { color: "#20211F", fontSize: 17, fontWeight: "600", textAlign: "center" },
  emptyDescription: { maxWidth: 280, marginTop: 8, color: "#777872", fontSize: 14, lineHeight: 21, textAlign: "center" }
});
