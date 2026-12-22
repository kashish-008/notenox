import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import { getAppSetting, setAppSetting } from "../features/settings/appSettingsRepository.js";
import { APP_THEMES } from "./tokens.js";

const AppThemeContext = createContext(null);
const VALID_APPEARANCES = ["system", "light", "dark"];

export function AppThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [appearance, setAppearance] = useState("system");

  useEffect(() => {
    let active = true;
    getAppSetting("appearance.mode", "system").then((saved) => {
      if (active && VALID_APPEARANCES.includes(saved)) setAppearance(saved);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  const mode = appearance === "system"
    ? (systemScheme === "dark" ? "dark" : "light")
    : appearance;
  const setAppearancePreference = useCallback(async (nextAppearance) => {
    if (!VALID_APPEARANCES.includes(nextAppearance)) {
      throw new TypeError("Appearance must be system, light, or dark.");
    }
    await setAppSetting("appearance.mode", nextAppearance);
    setAppearance(nextAppearance);
  }, []);

  const value = useMemo(() => ({
    appearance,
    mode,
    theme: APP_THEMES[mode],
    setAppearance: setAppearancePreference
  }), [appearance, mode, setAppearancePreference]);

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
}

export function useAppTheme() {
  const context = useContext(AppThemeContext);
  if (!context) throw new Error("useAppTheme must be used inside AppThemeProvider.");
  return context;
}
