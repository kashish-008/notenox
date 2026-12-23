import {
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Check,
  ChevronRight,
  Cloud,
  FileDown,
  Info,
  Monitor,
  Moon,
  Sun,
  UserRound,
} from "lucide-react-native";
import Constants from "expo-constants";
import { PageHeader } from "../src/components/navigation/PageHeader.js";
import { useAppTheme } from "../src/theme/ThemeProvider.js";

const APPEARANCES = [
  { id: "system", label: "System", Icon: Monitor },
  { id: "light", label: "Light", Icon: Sun },
  { id: "dark", label: "Dark", Icon: Moon },
];

function SettingRow({
  title,
  subtitle,
  value,
  Icon,
  theme,
  disabled,
  onPress,
  trailing,
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { opacity: disabled ? 0.48 : pressed ? 0.65 : 1 },
      ]}
    >
      {Icon ? <Icon size={19} color={theme.icon} strokeWidth={1.8} /> : null}
      <View style={styles.rowCopy}>
        <Text style={[styles.rowTitle, { color: theme.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.rowSubtitle, { color: theme.secondaryText }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text style={[styles.rowValue, { color: theme.secondaryText }]}>
          {value}
        </Text>
      ) : null}
      {trailing ||
        (onPress && !disabled ? (
          <ChevronRight size={17} color={theme.secondaryText} />
        ) : null)}
    </Pressable>
  );
}

function Section({ title, theme, children }) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.secondaryText }]}>
        {title}
      </Text>
      <View
        style={[
          styles.sectionBody,
          { backgroundColor: theme.surface, borderColor: theme.hairline },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme, appearance, setAppearance } = useAppTheme();

  const chooseAppearance = async (value) => {
    try {
      await setAppearance(value);
    } catch {
      Alert.alert(
        "Couldn't update appearance",
        "Your preference could not be saved. Please try again.",
      );
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar
        barStyle={theme.mode === "dark" ? "light-content" : "dark-content"}
        backgroundColor={theme.header}
      />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 58,
          paddingHorizontal: 18,
          paddingBottom: Math.max(insets.bottom, 20) + 28,
        }}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader
          title="Settings"
          theme={theme}
          onBack={() => router.back()}
          topInset={insets.top}
        />

        <Section title="Appearance" theme={theme}>
          <View style={styles.appearanceOptions}>
            {APPEARANCES.map(({ id, label, Icon }) => {
              const selected = appearance === id;
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => chooseAppearance(id)}
                  style={({ pressed }) => [
                    styles.appearanceOption,
                    {
                      backgroundColor: selected
                        ? theme.activeTabBackground
                        : "transparent",
                      opacity: pressed ? 0.65 : 1,
                    },
                  ]}
                >
                  <Icon
                    size={18}
                    color={selected ? theme.accent : theme.icon}
                    strokeWidth={1.8}
                  />
                  <Text style={[styles.appearanceLabel, { color: theme.text }]}>
                    {label}
                  </Text>
                  {selected ? (
                    <Check size={16} color={theme.accent} strokeWidth={2.2} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Section>

        <Section title="Account & sync" theme={theme}>
          <SettingRow
            title="Google account"
            subtitle="Guest mode · notes stay on this device"
            value="Not connected"
            Icon={UserRound}
            theme={theme}
            disabled
          />
          <View
            style={[styles.separator, { backgroundColor: theme.hairline }]}
          />
          <SettingRow
            title="Synchronization"
            subtitle="Cloud sync is not available yet"
            value="Unavailable"
            Icon={Cloud}
            theme={theme}
            disabled
          />
        </Section>

        <Section title="Backup & export" theme={theme}>
          <SettingRow
            title="Create backup"
            subtitle="Restorable JSON backup"
            Icon={FileDown}
            theme={theme}
            disabled
          />
          <View
            style={[styles.separator, { backgroundColor: theme.hairline }]}
          />
          <SettingRow
            title="Export notes"
            subtitle="Readable text export"
            Icon={FileDown}
            theme={theme}
            disabled
          />
          <View
            style={[styles.separator, { backgroundColor: theme.hairline }]}
          />
          <SettingRow
            title="Restore backup"
            subtitle="Import a previous Notenox backup"
            Icon={FileDown}
            theme={theme}
            disabled
          />
          <Text
            style={[styles.sectionFootnote, { color: theme.secondaryText }]}
          >
            Backup and export tools will be enabled when their file handling is
            implemented.
          </Text>
        </Section>

        <Section title="About" theme={theme}>
          <SettingRow
            title="Notenox"
            subtitle="A lightweight personal notes app"
            Icon={Info}
            theme={theme}
            value={`Version ${Constants.expoConfig?.version || "0.1.0"}`}
          />
        </Section>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  section: { marginTop: 26 },
  sectionTitle: {
    marginBottom: 9,
    marginLeft: 2,
    fontSize: 12,
    fontWeight: "600",
  },
  sectionBody: {
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  appearanceOptions: { flexDirection: "row", padding: 7, gap: 4 },
  appearanceOption: {
    flex: 1,
    minHeight: 64,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderRadius: 12,
  },
  appearanceLabel: { fontSize: 12, fontWeight: "600" },
  row: {
    minHeight: 62,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  rowCopy: { flex: 1 },
  rowTitle: { fontSize: 14, fontWeight: "500" },
  rowSubtitle: { marginTop: 3, fontSize: 11, lineHeight: 15 },
  rowValue: { fontSize: 11 },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 45 },
  sectionFootnote: {
    paddingHorizontal: 14,
    paddingTop: 2,
    paddingBottom: 13,
    fontSize: 11,
    lineHeight: 16,
  },
});
