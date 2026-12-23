import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { NOTE_COLORS, getNoteColors } from "../../theme/tokens.js";

export default function NoteColorPicker({
  visible,
  selectedCount,
  theme,
  onClose,
  onApply,
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable onPress={onClose} style={StyleSheet.absoluteFill} />
        <View
          style={[
            styles.modal,
            {
              backgroundColor: theme.surface,
              borderColor: theme.glassBorder,
            },
          ]}
        >
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: theme.text }]}>
                Note color
              </Text>
              <Text style={[styles.description, { color: theme.secondaryText }]}>
                Apply to {selectedCount} {selectedCount === 1 ? "note" : "notes"}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close color picker"
              onPress={onClose}
            >
              <Text style={[styles.closeText, { color: theme.secondaryText }]}>
                ×
              </Text>
            </Pressable>
          </View>

          <View style={styles.options}>
            {NOTE_COLORS.map((color) => {
              const colors = getNoteColors(color.id, theme.mode);
              return (
                <Pressable
                  key={color.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Apply ${color.id} note color`}
                  onPress={() => onApply(color.id)}
                  style={[
                    styles.option,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.accent,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.swatch,
                      { backgroundColor: colors.accent },
                    ]}
                  />
                  <Text style={[styles.optionLabel, { color: theme.text }]}>
                    {color.id.charAt(0).toUpperCase() + color.id.slice(1)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15,16,13,0.34)",
    justifyContent: "flex-end",
    padding: 14,
  },
  modal: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
    paddingBottom: 24,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  title: { fontSize: 18, fontWeight: "700" },
  description: { marginTop: 4, fontSize: 12 },
  closeText: { fontSize: 24, lineHeight: 27, fontWeight: "300" },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  option: {
    width: "48%",
    minHeight: 54,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 10,
  },
  swatch: { width: 16, height: 16, borderRadius: 8 },
  optionLabel: { fontSize: 13, fontWeight: "600" },
});
