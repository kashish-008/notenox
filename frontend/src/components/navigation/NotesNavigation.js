import { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";
import { BlurView } from "expo-blur";
import {
  ArrowUpDown,
  ListChecks,
  MoreHorizontal,
  NotebookText,
  Plus,
  Search,
  Settings2,
  Trash2
} from "lucide-react-native";

const MENU_ITEMS = [
  { id: "sort", label: "Sort notes", Icon: ArrowUpDown },
  { id: "select", label: "Select notes", Icon: ListChecks },
  { id: "trash", label: "Trash", Icon: Trash2 },
  { id: "settings", label: "Settings", Icon: Settings2 }
];

function getBlurMethod() {
  return Platform.OS === "android" ? "dimezisBlurViewSdk31Plus" : undefined;
}

export function NotesHeader({
  title,
  topInset,
  theme,
  blurTarget,
  onMenuAction
}) {
  const [menuVisible, setMenuVisible] = useState(false);
  const isDark = theme.mode === "dark";

  const handleMenuAction = (action) => {
    setMenuVisible(false);
    onMenuAction(action);
  };

  return (
    <>
      <View style={[styles.header, { height: topInset + 62 }]}>
        <BlurView
          blurTarget={blurTarget}
          blurMethod={getBlurMethod()}
          intensity={72}
          tint={theme.blurTint}
          style={StyleSheet.absoluteFill}
        />
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: theme.headerTint }
          ]}
        />

        <View style={[styles.headerContent, { paddingTop: topInset }]}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            {title}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open menu"
            accessibilityState={{ expanded: menuVisible }}
            hitSlop={8}
            onPress={() => setMenuVisible((visible) => !visible)}
            style={({ pressed }) => [
              styles.menuButton,
              {
                backgroundColor: menuVisible
                  ? theme.controlPressed
                  : theme.controlBackground,
                borderColor: theme.controlBorder,
                opacity: pressed ? 0.76 : 1
              }
            ]}
          >
            <MoreHorizontal size={22} color={theme.icon} strokeWidth={2} />
          </Pressable>
        </View>

        <View
          pointerEvents="none"
          style={[styles.headerBottomLine, { backgroundColor: theme.hairline }]}
        />
      </View>

      {menuVisible ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close menu"
            onPress={() => setMenuVisible(false)}
            style={StyleSheet.absoluteFill}
          />

          <View
            style={[
              styles.menu,
              {
                top: topInset + 68,
                backgroundColor: theme.menuBackground,
                borderColor: theme.menuBorder
              }
            ]}
          >
            {MENU_ITEMS.map(({ id, label, Icon }, index) => (
              <Pressable
                key={id}
                accessibilityRole="button"
                onPress={() => handleMenuAction(id)}
                style={({ pressed }) => [
                  styles.menuItem,
                  {
                    backgroundColor: pressed
                      ? theme.controlPressed
                      : "transparent",
                    borderBottomWidth: index === MENU_ITEMS.length - 1 ? 0 : StyleSheet.hairlineWidth,
                    borderBottomColor: theme.hairline
                  }
                ]}
              >
                <Icon size={17} color={theme.icon} strokeWidth={1.8} />
                <Text style={[styles.menuLabel, { color: theme.text }]}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </>
  );
}

export function GlassBottomBar({
  activeTab,
  onTabChange,
  onCreateNote,
  bottomInset,
  theme,
  blurTarget
}) {
  const isDark = theme.mode === "dark";

  const renderTab = (id, label, Icon) => {
    const isActive = activeTab === id;

    return (
      <Pressable
        key={id}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: isActive }}
        onPress={() => onTabChange(id)}
        style={({ pressed }) => [
          styles.tabButton,
          {
            backgroundColor: isActive
              ? theme.activeTabBackground
              : "transparent",
            opacity: pressed ? 0.72 : 1
          }
        ]}
      >
        <Icon
          size={19}
          color={isActive ? theme.activeIcon : theme.mutedIcon}
          strokeWidth={isActive ? 2.1 : 1.8}
        />
        <Text
          style={[
            styles.tabLabel,
            { color: isActive ? theme.activeIcon : theme.mutedIcon }
          ]}
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      style={[
        styles.bottomDock,
        { bottom: Math.max(bottomInset, 10) + 10 }
      ]}
    >
      <BlurView
        blurTarget={blurTarget}
        blurMethod={getBlurMethod()}
        intensity={82}
        tint={theme.blurTint}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: theme.glassTint }
        ]}
      />

      <View
        style={[
          styles.bottomContent,
          {
            backgroundColor: theme.glassSurface,
            borderColor: theme.glassBorder
          }
        ]}
      >
        {renderTab("notes", "Notes", NotebookText)}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Create a new note"
          onPress={onCreateNote}
          style={({ pressed }) => [
            styles.createButton,
            {
              backgroundColor: theme.createButton,
              transform: [{ scale: pressed ? 0.94 : 1 }]
            }
          ]}
        >
          <Plus size={23} color={theme.createButtonIcon} strokeWidth={2} />
        </Pressable>

        {renderTab("search", "Search", Search)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    overflow: "hidden"
  },
  headerContent: {
    flex: 1,
    paddingHorizontal: 22,
    paddingBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "600",
    letterSpacing: -0.45
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center"
  },
  headerBottomLine: {
    height: StyleSheet.hairlineWidth,
    width: "100%"
  },
  menu: {
    position: "absolute",
    right: 18,
    width: 206,
    paddingVertical: 5,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    elevation: 12,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.13,
    shadowRadius: 18
  },
  menuItem: {
    minHeight: 45,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  menuLabel: {
    fontSize: 14,
    fontWeight: "500"
  },
  bottomDock: {
    position: "absolute",
    alignSelf: "center",
    width: 258,
    height: 70,
    borderRadius: 36,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.48)",
    elevation: 12,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.14,
    shadowRadius: 18
  },
  bottomContent: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  tabButton: {
    width: 83,
    height: 54,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    gap: 3
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.1
  },
  createButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 5,
    elevation: 3
  }
});
