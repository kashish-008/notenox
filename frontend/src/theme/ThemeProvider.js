import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useColorScheme } from "react-native";
import {
  getAppSetting,
  setAppSetting,
} from "../features/settings/appSettingsRepository.js";
import { APP_THEMES } from "./tokens.js";

const ThemeContext = createContext(null);
const APPEARANCES = ["system", "light", "dark"];

export function AppThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [appearance, setAppearanceState] = useState("system");
  useEffect(() => {
    let active = true;
    getAppSetting("appearance.mode", "system")
      .then((value) => {
        if (active && APPEARANCES.includes(value)) setAppearanceState(value);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const mode =
    appearance === "system"
      ? systemScheme === "dark"
        ? "dark"
        : "light"
      : appearance;
  const setAppearance = useCallback(async (value) => {
    if (!APPEARANCES.includes(value))
      throw new TypeError("Invalid appearance mode.");
    await setAppSetting("appearance.mode", value);
    setAppearanceState(value);
  }, []);
  const value = useMemo(
    () => ({ appearance, mode, theme: APP_THEMES[mode], setAppearance }),
    [appearance, mode, setAppearance],
  );
  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const value = useContext(ThemeContext);
  if (!value)
    throw new Error("useAppTheme must be used within AppThemeProvider.");
  return value;
}
