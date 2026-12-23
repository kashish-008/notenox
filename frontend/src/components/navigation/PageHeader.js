import { Pressable, StyleSheet, Text, View } from "react-native";
import { ArrowLeft } from "lucide-react-native";

export function PageHeader({ title, theme, onBack, right, topInset = 0 }) {
  return (
    <View
      style={[
        styles.header,
        {
          height: topInset + 58,
          paddingTop: topInset,
          backgroundColor: theme.header,
          borderBottomColor: theme.hairline,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={onBack}
        style={({ pressed }) => [styles.back, { opacity: pressed ? 0.55 : 1 }]}
      >
        <ArrowLeft size={21} color={theme.icon} strokeWidth={1.9} />
      </Pressable>
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      <View style={styles.right}>{right || null}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    zIndex: 20,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  title: { flex: 1, fontSize: 20, fontWeight: "600", letterSpacing: -0.45 },
  right: { minWidth: 44, alignItems: "flex-end" },
});
