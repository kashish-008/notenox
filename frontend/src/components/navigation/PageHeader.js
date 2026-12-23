import { Pressable, StyleSheet, Text, View } from "react-native";
import { ArrowLeft } from "lucide-react-native";

export function PageHeader({ title, theme, onBack, right, bleed = 0 }) {
  return (
    <View style={[styles.header, { backgroundColor: theme.header, borderBottomColor: theme.hairline, marginHorizontal: -bleed }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack}
        style={({ pressed }) => [styles.back, { opacity: pressed ? 0.55 : 1 }]}>
        <ArrowLeft size={21} color={theme.icon} strokeWidth={1.9} />
      </Pressable>
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      <View style={styles.right}>{right || null}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { minHeight: 54, flexDirection: "row", alignItems: "center", borderBottomWidth: StyleSheet.hairlineWidth, shadowColor: "#000000", shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 7, elevation: 2, zIndex: 1 },
  back: { width: 44, height: 44, alignItems: "flex-start", justifyContent: "center" },
  title: { flex: 1, fontSize: 20, fontWeight: "600", letterSpacing: -0.45 },
  right: { minWidth: 44, alignItems: "flex-end" }
});
