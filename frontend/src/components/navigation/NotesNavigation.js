import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  Archive,
  ArrowDownAZ,
  ArrowDownWideNarrow,
  ArrowUpDown,
  Bell,
  CalendarClock,
  Check,
  Cloud,
  Copy,
  Grid2X2,
  List,
  Lock,
  MoreVertical,
  NotebookText,
  Pin,
  Plus,
  Palette,
  Search,
  Send,
  MoreHorizontal,
  Trash2,
  X,
} from "lucide-react-native";

const SPRING = {
  damping: 18,
  stiffness: 220,
  mass: 0.7,
  useNativeDriver: true,
};
const SORTS = [
  { id: "recent", label: "Recently modified", Icon: ArrowDownWideNarrow },
  { id: "created", label: "Recently created", Icon: CalendarClock },
  { id: "oldestModified", label: "Oldest modified", Icon: ArrowUpDown },
  { id: "oldestCreated", label: "Oldest created", Icon: CalendarClock },
  { id: "alphabetical", label: "Title A–Z", Icon: ArrowDownAZ },
];

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setReduced(Boolean(value));
    });
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduced,
    );
    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, []);
  return reduced;
}

export function NotesHeader({
  topInset,
  theme,
  onMenuAction,
  viewMode,
  sortBy,
  selectionMode = false,
  selectedCount = 0,
  totalCount = 0,
  selectionHeight = 58,
  onExitSelection,
  onToggleAll,
  onSelectionMenuAction,
}) {
  const [menuVisible, setMenuVisible] = useState(false);
  const [submenu, setSubmenu] = useState(null);
  const close = () => {
    setMenuVisible(false);
    setSubmenu(null);
  };
  const choose = (action, value) => {
    close();
    onMenuAction(action, value);
  };
  const rows =
    submenu === "sort"
      ? SORTS.map((item) => ({
          ...item,
          selected: item.id === sortBy,
          action: () => choose("sort", item.id),
        }))
      : submenu === "view"
        ? [
            {
              id: "list",
              label: "List",
              Icon: List,
              selected: viewMode === "list",
              action: () => choose("view", "list"),
            },
            {
              id: "grid",
              label: "Grid",
              Icon: Grid2X2,
              selected: viewMode === "grid",
              action: () => choose("view", "grid"),
            },
          ]
        : [
            {
              id: "view",
              label: "View",
              Icon: Grid2X2,
              action: () => setSubmenu("view"),
            },
            {
              id: "sort",
              label: "Sort",
              Icon: ArrowUpDown,
              action: () => setSubmenu("sort"),
            },
            {
              id: "sync",
              label: "Sync",
              Icon: Cloud,
              action: () => choose("sync"),
            },
            {
              id: "more",
              label: "More",
              Icon: MoreHorizontal,
              action: () => choose("more"),
            },
          ];

  return (
    <>
      <View
        style={[
          styles.header,
          {
            height: topInset + (selectionMode ? selectionHeight : 58),
            backgroundColor: theme.header,
          },
        ]}
      >
        <View style={styles.headerContent}>
          {selectionMode ? (
            <View style={styles.selectionHeaderLeft}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Exit selection mode"
                hitSlop={10}
                onPress={() => {
                  close();
                  onExitSelection();
                }}
                style={styles.exitSelectionButton}
              >
                <X size={22} color="#242520" strokeWidth={2} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Select all notes"
                accessibilityHint="Selects every note"
                onPress={onToggleAll}
                style={styles.selectionCountButton}
              >
                <Text style={styles.selectionCountText}>
                  {selectedCount}/{totalCount}
                </Text>
              </Pressable>
            </View>
          ) : (
            <Text style={styles.brand}>
              <Text style={{ color: theme.accent }}>Note</Text>
              <Text style={{ color: "#171815" }}>nox</Text>
            </Text>
          )}
          {!selectionMode ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open menu"
              accessibilityState={{ expanded: menuVisible }}
              hitSlop={12}
              onPress={() => {
                setMenuVisible((value) => !value);
                setSubmenu(null);
              }}
              style={({ pressed }) => [
                styles.menuButton,
                { opacity: pressed ? 0.55 : 1 },
              ]}
            >
              <MoreVertical size={22} color="#242520" strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>
        <View style={styles.headerShade} />
      </View>
      {menuVisible && !selectionMode ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <Pressable
            accessibilityLabel="Close menu"
            onPress={close}
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              styles.menu,
              {
                top: topInset + 68,
                width:
                  submenu === "sort" ? 190 : submenu === "view" ? 136 : 156,
                backgroundColor: "#FFFDF9",
                borderColor: theme.menuBorder,
              },
            ]}
          >
            {submenu && !selectionMode ? (
              <Pressable
                onPress={() => setSubmenu(null)}
                style={styles.menuBack}
              >
                <Text style={styles.menuBackText}>
                  ‹ {submenu === "sort" ? "Sort" : "View"}
                </Text>
              </Pressable>
            ) : null}
            {rows.map(({ id, label, Icon, selected, action }) => (
              <Pressable
                key={id}
                accessibilityRole="button"
                onPress={action}
                style={({ pressed }) => [
                  styles.menuItem,
                  {
                    backgroundColor: pressed
                      ? "rgba(35,36,30,0.07)"
                      : "transparent",
                  },
                ]}
              >
                <Icon size={17} color="#292A25" strokeWidth={1.8} />
                <Text style={styles.menuLabel}>{label}</Text>
                {selected ? <View style={styles.selectedMark} /> : null}
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </>
  );
}

function NavigationTab({ label, Icon, active, onPress, theme, reduceMotion }) {
  const selection = useRef(new Animated.Value(active ? 1 : 0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduceMotion) {
      selection.setValue(active ? 1 : 0);
      return;
    }
    Animated.spring(selection, {
      toValue: active ? 1 : 0,
      damping: 20,
      stiffness: 210,
      useNativeDriver: true,
    }).start();
  }, [active, reduceMotion, selection]);
  const animate = (pressed) =>
    Animated.spring(scale, {
      toValue: pressed && !reduceMotion ? 0.96 : 1,
      ...SPRING,
    }).start();
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      onPressIn={() => animate(true)}
      onPressOut={() => animate(false)}
      style={styles.tabPressable}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.tabSelection,
          { backgroundColor: theme.activeTabBackground, opacity: selection },
        ]}
      />
      <Animated.View style={[styles.tabContent, { transform: [{ scale }] }]}>
        <Icon
          size={19}
          color={active ? theme.activeIcon : theme.mutedIcon}
          strokeWidth={active ? 2.1 : 1.8}
        />
        <Text
          style={[
            styles.tabLabel,
            { color: active ? theme.activeIcon : theme.mutedIcon },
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
  theme,
  selectionMode = false,
  selectedCount = 0,
  onSelectionAction,
  selectionActions: customSelectionActions = null,
  selectionMoreActions: customSelectionMoreActions = null,
}) {
  const createScale = useRef(new Animated.Value(1)).current;
  const [moreMenuVisible, setMoreMenuVisible] = useState(false);
  const reduceMotion = useReducedMotion();
  const animateCreate = (pressed) =>
    Animated.spring(createScale, {
      toValue: pressed && !reduceMotion ? 0.92 : 1,
      ...SPRING,
    }).start();

  useEffect(() => {
    if (!selectionMode) setMoreMenuVisible(false);
  }, [selectionMode]);

  if (selectionMode) {
    const defaultActions = [
      { id: "archive", label: "Archive", Icon: Archive },
      { id: "delete", label: "Delete", Icon: Trash2, destructive: true },
      { id: "color", label: "Color", Icon: Palette },
      {
        id: "reminder",
        label: "Reminder",
        Icon: Bell,
        disabled: selectedCount > 2,
      },
      { id: "more", label: "More", Icon: MoreVertical, isMore: true },
    ];
    const actions = customSelectionActions || defaultActions;
    const trashActionWidths =
      actions.length === 2
        ? actions.map(({ label }) =>
            Math.max(76, Math.ceil(label.length * 5.6 + 40)),
          )
        : null;
    const selectionDockWidth = trashActionWidths
      ? Math.min(
          360,
          trashActionWidths.reduce((total, width) => total + width, 0) + 24,
        )
      : Math.min(360, Math.max(176, actions.length * 90 + 16));
    const defaultMoreActions = [
      { id: "duplicate", label: "Duplicate note", Icon: Copy },
      { id: "check", label: "Check", Icon: Check },
      { id: "pin", label: "Pin", Icon: Pin },
      { id: "send", label: "Send", Icon: Send },
      { id: "lock", label: "Lock", Icon: Lock },
    ];
    const moreActions = customSelectionMoreActions || defaultMoreActions;
    const dockBottom = Math.max(bottomInset, 10) + 10;
    return (
      <>
        <View
          style={[
            styles.bottomDock,
            styles.selectionBottomDock,
            {
              bottom: dockBottom,
              width: selectionDockWidth,
              maxWidth: "94%",
              backgroundColor: theme.glassSurface,
              borderColor: theme.glassBorder,
            },
          ]}
        >
          <View style={styles.selectionBottomContent}>
            {actions.map(
              ({ id, label, Icon, destructive, disabled, isMore }, index) => (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityLabel={isMore ? "More selection actions" : label}
                  accessibilityState={{
                    disabled: Boolean(disabled),
                    expanded: isMore ? moreMenuVisible : undefined,
                  }}
                  disabled={disabled}
                  onPress={() =>
                    isMore
                      ? setMoreMenuVisible((value) => !value)
                      : onSelectionAction(id)
                  }
                  style={({ pressed }) => [
                    styles.selectionAction,
                    trashActionWidths
                      ? { flex: trashActionWidths[index] }
                      : null,
                    { opacity: disabled ? 0.32 : pressed ? 0.58 : 1 },
                  ]}
                >
                  <Icon
                    size={19}
                    color={destructive ? "#C35D51" : theme.icon}
                    strokeWidth={1.9}
                  />
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.selectionActionLabel,
                      {
                        color: destructive ? "#C35D51" : theme.text,
                        textAlign: "center",
                      },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              ),
            )}
          </View>
        </View>
        {moreMenuVisible ? (
          <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            <Pressable
              accessibilityLabel="Close more actions"
              onPress={() => setMoreMenuVisible(false)}
              style={StyleSheet.absoluteFill}
            />
            <View
              style={[
                styles.selectionMoreMenu,
                {
                  bottom: dockBottom + 82,
                  backgroundColor: "#FFFDF9",
                  borderColor: theme.menuBorder,
                },
              ]}
            >
              {moreActions.map(({ id, label, Icon }) => (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  onPress={() => {
                    setMoreMenuVisible(false);
                    onSelectionAction(id);
                  }}
                  style={({ pressed }) => [
                    styles.menuItem,
                    {
                      backgroundColor: pressed
                        ? "rgba(35,36,30,0.07)"
                        : "transparent",
                    },
                  ]}
                >
                  <Icon size={17} color="#292A25" strokeWidth={1.8} />
                  <Text style={styles.menuLabel}>{label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </>
    );
  }

  return (
    <View
      style={[
        styles.bottomDock,
        {
          bottom: Math.max(bottomInset, 10) + 10,
          backgroundColor: theme.glassSurface,
          borderColor: theme.glassBorder,
        },
      ]}
    >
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
          onPressIn={() => animateCreate(true)}
          onPressOut={() => animateCreate(false)}
          style={styles.createButtonPressable}
        >
          <Animated.View
            style={[
              styles.createButton,
              {
                backgroundColor: theme.createButton,
                transform: [{ scale: createScale }],
              },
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
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    justifyContent: "flex-end",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 7,
    elevation: 2,
  },
  headerContent: {
    height: 58,
    paddingLeft: 22,
    paddingRight: 8,
    paddingBottom: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectionHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 13 },
  exitSelectionButton: {
    width: 32,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  selectionCountButton: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 2,
  },
  selectionCountText: {
    color: "#242520",
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.35,
  },
  brand: { fontSize: 28, fontWeight: "700", letterSpacing: -0.9 },
  menuButton: {
    width: 36,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  headerShade: { height: 1, backgroundColor: "rgba(30,31,26,0.08)" },
  menu: {
    position: "absolute",
    right: 18,
    paddingVertical: 6,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    elevation: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.13,
    shadowRadius: 16,
  },
  menuBack: {
    minHeight: 38,
    justifyContent: "center",
    paddingHorizontal: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(35,36,30,0.10)",
  },
  menuBackText: { color: "#77786F", fontSize: 12, fontWeight: "600" },
  menuItem: {
    minHeight: 44,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  menuLabel: { flex: 1, color: "#292A25", fontSize: 14, fontWeight: "500" },
  selectedMark: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#C66E4F",
  },
  bottomDock: {
    position: "absolute",
    alignSelf: "center",
    width: 258,
    height: 70,
    borderRadius: 36,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 5,
  },
  selectionBottomDock: { height: 72 },
  selectionBottomContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    paddingHorizontal: 5,
  },
  twoActionContent: { justifyContent: "center", gap: 4, paddingHorizontal: 10 },
  selectionAction: {
    flex: 1,
    minWidth: 0,
    height: 58,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: 18,
  },
  selectionMoreMenu: {
    position: "absolute",
    right: 18,
    minWidth: 190,
    paddingVertical: 6,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    elevation: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.13,
    shadowRadius: 16,
  },
  selectionActionLabel: {
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
  bottomContent: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 7,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tabPressable: {
    width: 83,
    height: 54,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  tabSelection: { ...StyleSheet.absoluteFillObject, borderRadius: 28 },
  tabContent: { alignItems: "center", justifyContent: "center", gap: 3 },
  tabLabel: { fontSize: 10, fontWeight: "600", letterSpacing: 0.1 },
  createButtonPressable: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  createButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
});
