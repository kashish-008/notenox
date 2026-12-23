import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";
import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { initializeDatabase } from "../src/database/database.js";
import { AppThemeProvider } from "../src/theme/ThemeProvider.js";
import { AppState } from "react-native";
import { useEffect as useEffectSession } from "react";
import { clearNoteUnlockSession } from "../src/features/notes/noteLockRepository.js";

export default function RootLayout() {
  const [databaseState, setDatabaseState] = useState("loading");

  const initialize = useCallback(async () => {
    setDatabaseState("loading");
    try {
      await initializeDatabase();
      setDatabaseState("ready");
    } catch {
      setDatabaseState("error");
    }
  }, []);

  useEffect(() => {
    initialize();
  }, [initialize]);

  useEffectSession(() => {
    const subscription = AppState.addEventListener("change", state => {
      if (state !== "active") clearNoteUnlockSession();
    });
    return () => subscription.remove();
  }, []);

  if (databaseState === "loading") {
    return (
      <View style={styles.stateScreen}>
        <ActivityIndicator size="small" color="#343630" />
        <Text style={styles.stateText}>Preparing your notes…</Text>
      </View>
    );
  }

  if (databaseState === "error") {
    return (
      <View style={styles.stateScreen}>
        <Text style={styles.errorTitle}>Your notes could not be opened</Text>
        <Text style={styles.stateText}>
          Your local data has not been intentionally changed. Try opening the database again.
        </Text>
        <Pressable accessibilityRole="button" onPress={initialize} style={styles.retryButton}>
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  stateScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    backgroundColor: "#F7F6F2"
  },
  stateText: {
    marginTop: 12,
    color: "#777872",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center"
  },
  errorTitle: {
    color: "#20211F",
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center"
  },
  retryButton: {
    marginTop: 20,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: "#E9E7DF"
  },
  retryText: {
    color: "#20211F",
    fontSize: 14,
    fontWeight: "600"
  }
});
