import { Pressable, StyleSheet, Text, View } from "react-native";
import { Archive, Check } from "lucide-react-native";
import { getNoteColors } from "../../theme/tokens.js";

export default function NoteListRow({
  note,
  selected,
  selectionMode,
  showArchiveIcon = false,
  leadingIcon: LeadingIcon,
  theme,
  dateLabel,
  onPressIn,
  onLongPress,
  onPress,
}) {
  const colors = getNoteColors(note.color, theme.mode);
  const Icon = LeadingIcon || (showArchiveIcon ? Archive : null);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={note.title || "Untitled note"}
      accessibilityState={{ selected }}
      delayLongPress={450}
      onPressIn={onPressIn}
      onLongPress={onLongPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: colors.surface,
          borderColor: selected ? theme.accent : "rgba(70,70,60,0.08)",
          opacity: pressed ? 0.78 : 1,
        },
      ]}
    >
      <View style={[styles.colorStrip, { backgroundColor: colors.accent }]} />
      <View style={styles.content}>
        {Icon ? (
          <Icon size={16} color={theme.secondaryText} strokeWidth={1.8} />
        ) : null}
        <Text
          numberOfLines={1}
          style={[
            styles.title,
            {
              color: theme.text,
              textDecorationLine: note.isCompleted ? "line-through" : "none",
              opacity: note.isCompleted ? 0.55 : 1,
            },
          ]}
        >
          {note.title || "Untitled note"}
        </Text>
      </View>
      {selectionMode ? (
        <View
          style={[
            styles.checkbox,
            {
              backgroundColor: selected ? theme.accent : "transparent",
              borderColor: selected ? theme.accent : theme.secondaryText,
            },
          ]}
        >
          {selected ? (
            <Check size={13} color="#FFFFFF" strokeWidth={3} />
          ) : null}
        </View>
      ) : (
        <Text style={[styles.date, { color: theme.secondaryText }]}>
          {dateLabel}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 64,
    marginBottom: 4,
    borderRadius: 2,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "stretch",
    borderWidth: 1.5,
  },
  colorStrip: { width: 4, flexShrink: 0 },
  content: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  title: {
    flex: 1,
    minWidth: 0,
    fontSize: 20,
    fontWeight: "500",
    letterSpacing: -0.2,
  },
  date: {
    fontSize: 14,
    flexShrink: 0,
    alignSelf: "center",
    paddingRight: 14,
    paddingLeft: 6,
  },
  checkbox: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 1.4,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },
});
