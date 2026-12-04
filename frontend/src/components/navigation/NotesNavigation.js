import { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";
import { LiquidGlassView } from "@uginy/react-native-liquid-glass";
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

function supportsLiquidGlass() {
  if (Platform.OS === "android") {
    return Number(Platform.Version) >= 33;
  }

  if (Platform.OS === "ios") {
    return Number.parseInt(String(Platform.Version), 10) >= 15;
  }

  return false;
}

function GlassSurface({
  children,
  theme,
  style,
  radius = 20,
  fallbackBackgroundColor
}) {
  const surfaceStyle = [
    styles.glassSurface,
    { borderRadius: radius },
    style
  ];

  if (supportsLiquidGlass()) {
    return (
      <LiquidGlassView
        blurRadius={0}
        refractionStrength={0.035}
        ior={1.16}
        chromaticAberration={0}
        magnification={1.02}
        tintColor={theme.glassTintColor}
        glassOpacity={theme.glassOpacity}
        edgeGlowIntensity={0.16}
        fresnelPower={3}
        glareIntensity={0.12}
        borderIntensity={0.2}
        edgeWidth={1.4}
        iridescence={0}
        noiseIntensity={0}
        shadowOpacity={0}
        cornerRadius={radius}
        style={surfaceStyle}
      >
        {children}
      </LiquidGlassView>
    );
  }

  return (
    <View
      style={[
        surfaceStyle,
        {
          backgroundColor: fallbackBackgroundColor ?? theme.glassSurface,
          borderColor: theme.glassBorder,
          borderWidth: StyleSheet.hairlineWidth
        },
        styles.fallbackGlass
      ]}
    >
      {children}
      <View pointerEvents="none" style={styles.fallbackTopReflection} />
      <View pointerEvents="none" style={styles.fallbackLowerReflection} />
    </View>
  );
}

export function NotesHeader({
  title,
  topInset,
  theme,
  onMenuAction
}) {
  const [menuVisible, setMenuVisible] = useState(false);
  const handleMenuAction = (action) => {
    setMenuVisible(false);
    onMenuAction(action);
  };

  return (
    <>
      <View style={[styles.header, { height: topInset + 62 }]}>
        <GlassSurface
          theme={theme}
          radius={0}
          fallbackBackgroundColor={theme.headerGlassSurface}
          style={StyleSheet.absoluteFill}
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

          <GlassSurface
            theme={theme}
            radius={17}
            fallbackBackgroundColor={theme.menuGlassSurface}
            style={[styles.menu, { top: topInset + 68 }]}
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
          </GlassSurface>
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
  theme
}) {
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
      <GlassSurface
        theme={theme}
        radius={36}
        fallbackBackgroundColor={theme.glassSurface}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.bottomContent}>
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
  glassSurface: {
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "transparent"
  },
  fallbackGlass: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8
  },
  fallbackTopReflection: {
    position: "absolute",
    top: 0,
    left: 18,
    right: 18,
    height: 1.5,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.42)"
  },
  fallbackLowerReflection: {
    position: "absolute",
    right: 1,
    bottom: 8,
    width: 1,
    height: "42%",
    borderRadius: 1,
    backgroundColor: "rgba(255,255,255,0.12)"
  },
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
