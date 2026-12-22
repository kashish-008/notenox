import { Alert, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Archive, Brush, ChevronRight, Cloud, FileDown, Settings2, Trash2, UserRound } from "lucide-react-native";
import { PageHeader } from "../src/components/navigation/PageHeader.js";
import { useAppTheme } from "../src/theme/ThemeProvider.js";

const SHORTCUTS = [
  { id: "trash", label: "Trash", Icon: Trash2, route: "/trash" },
  { id: "backup", label: "Backup & Export", Icon: FileDown, disabled: true },
  { id: "appearance", label: "Appearance", Icon: Brush, route: "/settings?section=appearance" },
  { id: "settings", label: "Settings", Icon: Settings2, route: "/settings" }
];

export default function MoreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();

  const openShortcut = (item) => {
    if (item.disabled) {
      Alert.alert("Coming soon", "Backup and export will be available in a future update.");
      return;
    }
    router.push(item.route);
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={theme.mode === "dark" ? "light-content" : "dark-content"} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 18, paddingBottom: Math.max(insets.bottom, 20) + 24 }}
        showsVerticalScrollIndicator={false}>
        <PageHeader title="More" theme={theme} onBack={() => router.back()} />
        <View style={[styles.accountPanel, { backgroundColor: theme.surface, borderColor: theme.hairline }]}>
          <View style={[styles.accountIcon, { backgroundColor: theme.background }]}>
            <UserRound size={21} color={theme.icon} strokeWidth={1.8} />
          </View>
          <View style={styles.accountCopy}>
            <Text style={[styles.accountTitle, { color: theme.text }]}>Guest mode</Text>
            <Text style={[styles.accountSubtitle, { color: theme.secondaryText }]}>Your notes are stored on this device</Text>
          </View>
          <View style={styles.guestPill}><Text style={[styles.guestText, { color: theme.secondaryText }]}>Local</Text></View>
        </View>

        <Text style={[styles.sectionTitle, { color: theme.secondaryText }]}>Your space</Text>
        <View style={styles.shortcutGrid}>
          {SHORTCUTS.map(({ id, label, Icon, disabled, route }) => (
            <Pressable key={id} accessibilityRole="button" accessibilityState={{ disabled: Boolean(disabled) }}
              onPress={() => openShortcut({ id, disabled, route })}
              style={({ pressed }) => [styles.shortcut, { backgroundColor: theme.surface, borderColor: theme.hairline, opacity: disabled ? 0.48 : pressed ? 0.7 : 1 }]}>
              <View style={[styles.shortcutIcon, { backgroundColor: theme.background }]}>
                <Icon size={21} color={theme.icon} strokeWidth={1.8} />
              </View>
              <Text style={[styles.shortcutLabel, { color: theme.text }]}>{label}</Text>
              {disabled ? <Text style={[styles.soon, { color: theme.secondaryText }]}>Coming soon</Text> : null}
            </Pressable>
          ))}
        </View>

        <View style={[styles.syncRow, { borderTopColor: theme.hairline }]}>
          <Cloud size={18} color={theme.secondaryText} strokeWidth={1.8} />
          <View style={styles.syncCopy}>
            <Text style={[styles.syncTitle, { color: theme.text }]}>Cloud sync</Text>
            <Text style={[styles.syncSubtitle, { color: theme.secondaryText }]}>Connect a Google account in a future update</Text>
          </View>
          <Text style={[styles.syncStatus, { color: theme.secondaryText }]}>Not connected</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  accountPanel: { minHeight: 78, marginTop: 22, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", borderRadius: 18, borderWidth: StyleSheet.hairlineWidth },
  accountIcon: { width: 44, height: 44, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  accountCopy: { flex: 1, marginLeft: 12 },
  accountTitle: { fontSize: 15, fontWeight: "650" },
  accountSubtitle: { marginTop: 4, fontSize: 12 },
  guestPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: "rgba(130,130,120,0.10)" },
  guestText: { fontSize: 11, fontWeight: "600" },
  sectionTitle: { marginTop: 30, marginBottom: 12, fontSize: 12, fontWeight: "650" },
  shortcutGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  shortcut: { width: "48%", minHeight: 116, padding: 14, borderRadius: 17, borderWidth: StyleSheet.hairlineWidth, justifyContent: "space-between" },
  shortcutIcon: { width: 38, height: 38, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  shortcutLabel: { marginTop: 12, fontSize: 13, fontWeight: "600" },
  soon: { marginTop: 4, fontSize: 10 },
  syncRow: { minHeight: 76, marginTop: 26, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", alignItems: "center", gap: 12 },
  syncCopy: { flex: 1 },
  syncTitle: { fontSize: 14, fontWeight: "600" },
  syncSubtitle: { marginTop: 4, fontSize: 11 },
  syncStatus: { fontSize: 11 }
});
