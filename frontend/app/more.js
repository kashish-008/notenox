import {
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
  Archive,
  ChevronRight,
  FileDown,
  Settings2,
  StickyNote,
  Trash2,
  UserRound,
} from "lucide-react-native";
import { PageHeader } from "../src/components/navigation/PageHeader.js";
import { useAppTheme } from "../src/theme/ThemeProvider.js";

const SHORTCUTS = [
  {
    id: "all-notes",
    label: "All Notes",
    Icon: StickyNote,
    route: "/all-notes",
  },
  { id: "archive", label: "Archive", Icon: Archive, route: "/archive" },
  { id: "trash", label: "Trash", Icon: Trash2, route: "/trash" },
];

export default function MoreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar
        barStyle={theme.mode === "dark" ? "light-content" : "dark-content"}
        backgroundColor={theme.header}
      />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 58,
          paddingHorizontal: 10,
          paddingBottom: Math.max(insets.bottom, 20) + 28,
        }}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader
          title="More"
          theme={theme}
          onBack={() => router.back()}
          topInset={insets.top}
        />

        <View
          style={[
            styles.accountPanel,
            { backgroundColor: theme.surface, borderColor: theme.hairline },
          ]}
        >
          <View
            style={[styles.accountIcon, { backgroundColor: theme.background }]}
          >
            <UserRound size={22} color={theme.icon} strokeWidth={1.8} />
          </View>
          <View style={styles.accountCopy}>
            <Text style={[styles.accountTitle, { color: theme.text }]}>
              Guest mode
            </Text>
            <Text
              style={[styles.accountSubtitle, { color: theme.secondaryText }]}
            >
              Your notes are stored on this device
            </Text>
          </View>
          <View
            style={[styles.guestPill, { backgroundColor: theme.background }]}
          >
            <Text style={[styles.guestText, { color: theme.secondaryText }]}>
              Local
            </Text>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: theme.secondaryText }]}>
          Your space
        </Text>
        <View style={styles.shortcutGrid}>
          {SHORTCUTS.map(({ id, label, Icon, route }) => (
            <Pressable
              key={id}
              accessibilityRole="button"
              onPress={() => router.push(route)}
              style={({ pressed }) => [
                styles.shortcut,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.hairline,
                  opacity: pressed ? 0.68 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.shortcutIcon,
                  { backgroundColor: theme.background },
                ]}
              >
                <Icon size={21} color={theme.icon} strokeWidth={1.8} />
              </View>
              <Text style={[styles.shortcutLabel, { color: theme.text }]}>
                {label}
              </Text>
              <ChevronRight
                size={15}
                color={theme.secondaryText}
                style={styles.shortcutArrow}
              />
            </Pressable>
          ))}
        </View>

        <Text
          style={[
            styles.sectionTitle,
            styles.toolsTitle,
            { color: theme.secondaryText },
          ]}
        >
          App
        </Text>
        <View
          style={[
            styles.group,
            { backgroundColor: theme.surface, borderColor: theme.hairline },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/settings")}
            style={({ pressed }) => [
              styles.groupRow,
              { opacity: pressed ? 0.65 : 1 },
            ]}
          >
            <View
              style={[styles.rowIcon, { backgroundColor: theme.background }]}
            >
              <Settings2 size={19} color={theme.icon} strokeWidth={1.8} />
            </View>
            <View style={styles.rowCopy}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                Settings
              </Text>
              <Text
                style={[styles.rowSubtitle, { color: theme.secondaryText }]}
              >
                Preferences, account and app information
              </Text>
            </View>
            <ChevronRight size={17} color={theme.secondaryText} />
          </Pressable>
          <View
            style={[styles.separator, { backgroundColor: theme.hairline }]}
          />
          <View style={[styles.groupRow, styles.disabledRow]}>
            <View
              style={[styles.rowIcon, { backgroundColor: theme.background }]}
            >
              <FileDown
                size={19}
                color={theme.secondaryText}
                strokeWidth={1.8}
              />
            </View>
            <View style={styles.rowCopy}>
              <Text style={[styles.rowTitle, { color: theme.secondaryText }]}>
                Backup & Export
              </Text>
              <Text
                style={[styles.rowSubtitle, { color: theme.secondaryText }]}
              >
                Coming soon · save or export your notes
              </Text>
            </View>
            <Text style={[styles.comingSoon, { color: theme.secondaryText }]}>
              Soon
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  accountPanel: {
    minHeight: 82,
    marginTop: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  accountIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  accountCopy: { flex: 1, marginLeft: 13 },
  accountTitle: { fontSize: 16, fontWeight: "600", letterSpacing: -0.2 },
  accountSubtitle: { marginTop: 4, fontSize: 12, lineHeight: 17 },
  guestPill: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 20 },
  guestText: { fontSize: 11, fontWeight: "600" },
  sectionTitle: {
    marginTop: 28,
    marginBottom: 11,
    marginLeft: 2,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.1,
  },
  shortcutGrid: { flexDirection: "row", gap: 10 },
  shortcut: {
    flex: 1,
    minWidth: 0,
    minHeight: 112,
    padding: 13,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "space-between",
  },
  shortcutIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  shortcutLabel: { marginTop: 14, fontSize: 14, fontWeight: "600" },
  shortcutArrow: { position: "absolute", right: 12, bottom: 14 },
  toolsTitle: { marginTop: 28 },
  group: {
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  groupRow: {
    minHeight: 72,
    paddingHorizontal: 13,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  rowIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  rowCopy: { flex: 1 },
  rowTitle: { fontSize: 14, fontWeight: "600" },
  rowSubtitle: { marginTop: 4, fontSize: 11, lineHeight: 15 },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 64 },
  disabledRow: { opacity: 0.78 },
  comingSoon: { fontSize: 10, fontWeight: "600" },
});
