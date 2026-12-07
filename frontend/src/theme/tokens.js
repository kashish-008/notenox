export const NOTE_COLORS = [
  { id: "sage", light: "#DCE8D9", dark: "#435746" },
  { id: "sand", light: "#F0E4CE", dark: "#65563F" },
  { id: "rose", light: "#F0D9D7", dark: "#684747" },
  { id: "blue", light: "#D9E6EF", dark: "#40596A" },
  { id: "lavender", light: "#E5DFF0", dark: "#554C6B" },
  { id: "peach", light: "#F2DFD0", dark: "#6A5142" },
  { id: "mint", light: "#D8E9E2", dark: "#405F54" },
  { id: "slate", light: "#DFE3E7", dark: "#4D5964" }
];

export function getRandomNoteColor() {
  return NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)].id;
}

export function getNoteColor(color, mode = "light") {
  const token = NOTE_COLORS.find((item) => item.id === color);
  if (!token) return mode === "dark" ? "#3A3B35" : "#E7E5DE";
  return mode === "dark" ? token.dark : token.light;
}

export const APP_THEMES = {
  light: {
    mode: "light",
    background: "#F6F5F1",
    surface: "#FFFFFF",
    header: "#FFFDF9",
    text: "#22231F",
    secondaryText: "#85867F",
    mutedIcon: "#85867F",
    icon: "#292A25",
    accent: "#C66E4F",
    menuBackground: "#FFFFFF",
    menuBorder: "rgba(31, 32, 27, 0.08)",
    glassSurface: "rgba(255,255,255,0.78)",
    glassBorder: "rgba(255,255,255,0.88)",
    activeTabBackground: "rgba(255,255,255,0.9)",
    createButton: "#292A25",
    createButtonIcon: "#FFFFFF",
    hairline: "rgba(45,46,40,0.10)",
    controlPressed: "rgba(40,41,35,0.07)"
  },
  dark: {
    mode: "dark",
    background: "#171815",
    surface: "#22231F",
    header: "#FFFDF9",
    text: "#F1F0EA",
    secondaryText: "#A4A59D",
    mutedIcon: "#A4A59D",
    icon: "#22231F",
    accent: "#C66E4F",
    menuBackground: "#FFFDF9",
    menuBorder: "rgba(31, 32, 27, 0.08)",
    glassSurface: "rgba(45,46,40,0.82)",
    glassBorder: "rgba(255,255,255,0.14)",
    activeTabBackground: "rgba(255,255,255,0.12)",
    createButton: "#F1F0EA",
    createButtonIcon: "#22231F",
    hairline: "rgba(255,255,255,0.10)",
    controlPressed: "rgba(255,255,255,0.12)"
  }
};

export const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const RADII = { sm: 10, md: 16, lg: 22, pill: 36 };
export const TYPE = {
  small: 11,
  caption: 12,
  body: 14,
  title: 16,
  heading: 22
};
