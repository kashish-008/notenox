import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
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

const SPRING = {
  damping: 18,
  stiffness: 220,
  mass: 0.7,
  useNativeDriver: true
};

function useReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    let mounted = true;

    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReducedMotion(Boolean(enabled));
    });

    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReducedMotion
    );

    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, []);

  return reducedMotion;
}

function supportsLiquidGlass() {
  if (Platform.OS === "android") return Number(Platform.Version) >= 33;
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
  fallbackBackgroundColor,
  material = "standard"
}) {
  const surfaceStyle = [
    styles.glassSurface,
    { borderRadius: radius },
    style
  ];

  if (supportsLiquidGlass()) {
    const isMenu = material === "menu";

    return (
      <LiquidGlassView
        blurRadius={0}
        refractionStrength={isMenu ? 0.028 : 0.035}
        ior={1.16}
        chromaticAberration={0}
        magnification={1.015}
        tintColor={theme.glassTintColor}
        glassOpacity={theme.glassOpacity}
        edgeGlowIntensity={isMenu ? 0.2 : 0.16}
        fresnelPower={3}
        glareIntensity={0.12}
        borderIntensity={isMenu ? 0.24 : 0.2}
        edgeWidth={isMenu ? 1.6 : 1.4}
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

function MenuItem({ item, index, theme, onPress }) {
  const { Icon, label } = item;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuItem,
        {
          backgroundColor: pressed ? theme.controlPressed : "transparent",
          borderBottomWidth:
            index === MENU_ITEMS.length - 1 ? 0 : StyleSheet.hairlineWidth,
          borderBottomColor: theme.hairline
        }
      ]}
    >
      <Icon size={18} color={theme.icon} strokeWidth={1.8} />
      <Text style={[styles.menuLabel, { color: theme.text }]}>{label}</Text>
    </Pressable>
  );
}

export function NotesHeader({ title, topInset, theme, onMenuAction }) {
  const [menuVisible, setMenuVisible] = useState(false);
  const [menuMounted, setMenuMounted] = useState(false);
  const menuProgress = useRef(new Animated.Value(0)).current;
  const menuButtonScale = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (menuVisible) {
      menuProgress.setValue(0);
      Animated.timing(menuProgress, {
        toValue: 1,
        duration: reduceMotion ? 0 : 190,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      }).start();
      return;
    }

    if (menuMounted) {
      Animated.timing(menuProgress, {
        toValue: 0,
        duration: reduceMotion ? 0 : 135,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true
      }).start(({ finished }) => {
        if (finished) setMenuMounted(false);
      });
    }
  }, [menuVisible, menuMounted, menuProgress, reduceMotion]);

  const toggleMenu = () => {
    if (menuVisible) {
      setMenuVisible(false);
      return;
    }

    setMenuMounted(true);
    setMenuVisible(true);
  };

  const handleMenuAction = (action) => {
    setMenuVisible(false);
    onMenuAction(action);
  };

  const menuAnimatedStyle = {
    opacity: menuProgress,
    transform: [
      {
        translateY: menuProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [-7, 0]
        })
      },
      {
        scale: menuProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [0.96, 1]
        })
      }
    ]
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
            onPress={toggleMenu}
            onPressIn={() => {
              if (reduceMotion) return;
              Animated.spring(menuButtonScale, {
                toValue: 0.93,
                ...SPRING
              }).start();
            }}
            onPressOut={() => {
              Animated.spring(menuButtonScale, {
                toValue: 1,
                ...SPRING
              }).start();
            }
          >
            <Animated.View
              style={[
                styles.menuButton,
                {
                  backgroundColor: menuVisible
                    ? theme.controlPressed
                    : theme.controlBackground,
                  borderColor: theme.controlBorder,
                  transform: [{ scale: menuButtonScale }]
                }
              ]}
            >
              <MoreHorizontal size={22} color={theme.icon} strokeWidth={2} />
            </Animated.View>
          </Pressable>
        </View>

        <View
          pointerEvents="none"
          style={[
            styles.headerBottomLine,
            { backgroundColor: theme.hairline }
          ]}
        />
      </View>

      {menuMounted ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <Animated.View
            pointerEvents={menuVisible ? "auto" : "none"}
            style={[StyleSheet.absoluteFill, { opacity: menuProgress }]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close menu"
              onPress={() => setMenuVisible(false)}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>

          <Animated.View
            style={[
              styles.menuPosition,
              { top: topInset + 68 },
              menuAnimatedStyle
            ]}
            pointerEvents={menuVisible ? "auto" : "none"}
          >
            <GlassSurface
              theme={theme}
              radius={19}
              material="menu"
              fallbackBackgroundColor={theme.menuGlassSurface}
              style={styles.menu}
            >
              {MENU_ITEMS.map((item, index) => (
                <MenuItem
                  key={item.id}
                  item={item}
                  index={index}
                  theme={theme}
                  onPress={() => handleMenuAction(item.id)}
                />
              ))}
            </GlassSurface>
          </Animated.View>
        </View>
      ) : null}
    </>
  );
}

function NavigationTab({
  label,
  Icon,
  active,
  onPress,
  theme,
  reduceMotion
}) {
  const selectionProgress = useRef(new Animated.Value(active ? 1 : 0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) {
      selectionProgress.setValue(active ? 1 : 0);
      return;
    }

    Animated.spring(selectionProgress, {
      toValue: active ? 1 : 0,
      damping: 20,
      stiffness: 210,
      mass: 0.75,
      useNativeDriver: true
    }).start();
  }, [active, reduceMotion, selectionProgress]);

  const animatePress = (pressed) => {
    Animated.spring(pressScale, {
      toValue: pressed && !reduceMotion ? 0.96 : 1,
      ...SPRING
    }).start();
  };

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      onPressIn={() => animatePress(true)}
      onPressOut={() => animatePress(false)}
      style={styles.tabPressable}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.tabSelection,
          {
            backgroundColor: theme.activeTabBackground,
            opacity: selectionProgress,
            transform: [
              {
                scale: selectionProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.88, 1]
                })
              }
            ]
          }
        ]}
      />
      <Animated.View
        style={[
          styles.tabContent,
          { transform: [{ scale: pressScale }] }
        ]}
      >
        <Icon
          size={19}
          color={active ? theme.activeIcon : theme.mutedIcon}
          strokeWidth={active ? 2.1 : 1.8}
        />
        <Text
          style={[
            styles.tabLabel,
            { color: active ? theme.activeIcon : theme.mutedIcon }
          ]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export function GlassBottomBar({
  activeTab,
  onTabChange,
  onCreateNote,
  bottomInset,
  theme
}) {
  const createScale = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReducedMotion();

  const animateCreatePress = (pressed) => {
    Animated.spring(createScale, {
      toValue: pressed && !reduceMotion ? 0.92 : 1,
      ...SPRING
    }).start();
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
        <NavigationTab
          label="Notes"
          Icon={NotebookText}
          active={activeTab === "notes"}
          onPress={() => onTabChange("notes")}
          theme={theme}
          reduceMotion={reduceMotion}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Create a new note"
          onPress={onCreateNote}
          onPressIn={() => animateCreatePress(true)}
          onPressOut={() => animateCreatePress(false)}
          style={styles.createButtonPressable}
        >
          <Animated.View
            style={[
              styles.createButton,
              {
                backgroundColor: theme.createButton,
                transform: [{ scale: createScale }]
              }
            ]}
          >
            <Plus size={23} color={theme.createButtonIcon} strokeWidth={2} />
          </Animated.View>
        </Pressable>

        <NavigationTab
          label="Search"
          Icon={Search}
          active={activeTab === "search"}
          onPress={() => onTabChange("search")}
          theme={theme}
          reduceMotion={reduceMotion}
        />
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
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3
  },
  fallbackTopReflection: {
    position: "absolute",
    top: 0,
    left: 18,
    right: 18,
    height: 1.5,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.48)"
  },
  fallbackLowerReflection: {
    position: "absolute",
    right: 1,
    bottom: 8,
    width: 1,
    height: "42%",
    borderRadius: 1,
    backgroundColor: "rgba(255,255,255,0.14)"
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
  menuPosition: {
    position: "absolute",
    right: 18,
    width: 218
  },
  menu: {
    width: "100%",
    paddingVertical: 5,
    overflow: "hidden"
  },
  menuItem: {
    minHeight: 47,
    paddingHorizontal: 16,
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
    overflow: "hidden"
  },
  bottomContent: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 7,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  tabPressable: {
    width: 83,
    height: 54,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center"
  },
  tabSelection: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 28
  },
  tabContent: {
    alignItems: "center",
    justifyContent: "center",
    gap: 3
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.1
  },
  createButtonPressable: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center"
  },
  createButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2
  }
});
