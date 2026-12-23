export const NOTE_COLORS = [
  {
    id: "yellow",
    light: { surface: "#FFF8B8", accent: "#E7C943" },
    dark: { surface: "#45401F", accent: "#D5B83E" },
  },
  {
    id: "lavender",
    light: { surface: "#E9EAFE", accent: "#287BC1" },
    dark: { surface: "#30364A", accent: "#6EA9DF" },
  },
  {
    id: "pink",
    light: { surface: "#FCE8EA", accent: "#E34C55" },
    dark: { surface: "#482D34", accent: "#D96B75" },
  },
  {
    id: "peach",
    light: { surface: "#FFEBD9", accent: "#F09A25" },
    dark: { surface: "#493729", accent: "#D99036" },
  },
  {
    id: "green",
    light: { surface: "#E5F1DF", accent: "#63965A" },
    dark: { surface: "#2F4030", accent: "#82B878" },
  },
  {
    id: "blue",
    light: { surface: "#E2F0F7", accent: "#388EB8" },
    dark: { surface: "#293D49", accent: "#69AFCF" },
  },
  {
    id: "mint",
    light: { surface: "#DDF2E8", accent: "#55A77E" },
    dark: { surface: "#294137", accent: "#78C49B" },
  },
  {
    id: "aqua",
    light: { surface: "#DDF1F2", accent: "#479DA3" },
    dark: { surface: "#294044", accent: "#70B9BE" },
  },
  {
    id: "sand",
    light: { surface: "#F3E9D8", accent: "#B58B55" },
    dark: { surface: "#453B2D", accent: "#D0A66D" },
  },
  {
    id: "coral",
    light: { surface: "#F7E1D9", accent: "#D47D68" },
    dark: { surface: "#49332F", accent: "#E29A84" },
  },
];

export function getRandomNoteColor() {
  return NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)].id;
}

export function getNoteColors(color, mode = "light") {
  const token = NOTE_COLORS.find((item) => item.id === color);
  if (!token) {
    return mode === "dark"
      ? { surface: "#30312C", accent: "#85867F" }
      : { surface: "#ECEBE5", accent: "#A5A49B" };
  }
  return token[mode] || token.light;
}

export function getNoteColor(color, mode = "light") {
  return getNoteColors(color, mode).accent;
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
    controlPressed: "rgba(40,41,35,0.07)",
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
    controlPressed: "rgba(255,255,255,0.12)",
  },
};

export const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const RADII = { sm: 10, md: 16, lg: 22, pill: 36 };
export const TYPE = {
  small: 11,
  caption: 12,
  body: 14,
  title: 16,
  heading: 22,
};
