import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Fingerprint, LockKeyhole } from "lucide-react-native";
import * as LocalAuthentication from "expo-local-authentication";
import { useAppTheme } from "../../src/theme/ThemeProvider.js";
import {
  isNoteLockPinConfigured,
  lockNote,
  markNoteUnlocked,
  clearNoteUnlockFor,
  setNoteLockPin,
  verifyNoteLockPin,
} from "../../src/features/notes/noteLockRepository.js";

export default function NoteLockScreen() {
  const params = useLocalSearchParams();
  const noteId = Array.isArray(params.id) ? params.id[0] : params.id;
  const returnTo = Array.isArray(params.returnTo)
    ? params.returnTo[0]
    : params.returnTo || "/";
  const rawAction = Array.isArray(params.action)
    ? params.action[0]
    : params.action;
  const action = rawAction === "unlock" ? "unlock" : "lock";
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pin, setPin] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState("Use biometrics");

  useEffect(() => {
    let active = true;
    Promise.all([
      isNoteLockPinConfigured(),
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ])
      .then(([hasPin, hasHardware, enrolled, types]) => {
        if (!active) return;
        setConfigured(hasPin);
        const available = Boolean(hasHardware && enrolled);
        setBiometricAvailable(available);
        if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT))
          setBiometricLabel("Use fingerprint");
        else if (
          types.includes(
            LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION,
          )
        )
          setBiometricLabel("Use Face ID");
        else setBiometricLabel("Use device biometrics");
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setError("Security settings could not be opened.");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [noteId]);

  const submit = useCallback(async () => {
    setError("");
    if (!/^\d{4,8}$/.test(pin)) {
      setError("Enter a PIN with 4 to 8 digits.");
      return;
    }
    try {
      if (!configured) {
        if (action === "unlock") {
          setError("A PIN has not been configured for this locked note.");
          return;
        }
        if (pin !== confirmation) {
          setError("The PINs do not match.");
          return;
        }
        await setNoteLockPin(pin);
        await lockNote(noteId);
        clearNoteUnlockFor(noteId);
        router.dismissTo(returnTo);
        return;
      }
      const valid = await verifyNoteLockPin(pin);
      if (!valid) {
        setError("Incorrect PIN. Try again.");
        setPin("");
        return;
      }
      if (action === "lock") {
        await lockNote(noteId);
        clearNoteUnlockFor(noteId);
        router.dismissTo(returnTo);
        return;
      }
      markNoteUnlocked(noteId);
      router.replace({
        pathname: "/note/[id]",
        params: { id: noteId, returnTo },
      });
    } catch {
      Alert.alert(
        "Couldn't update note lock",
        "Your note lock could not be updated. Please try again.",
      );
    }
  }, [action, configured, confirmation, noteId, pin, returnTo, router]);

  const unlockWithBiometrics = useCallback(async () => {
    setError("");
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Unlock your Notenox note",
        cancelLabel: "Use PIN",
        disableDeviceFallback: true,
      });
      if (result.success) {
        markNoteUnlocked(noteId);
        router.replace({
          pathname: "/note/[id]",
          params: { id: noteId, returnTo },
        });
      }
    } catch {
      setError("Biometric unlock is unavailable. Use your PIN instead.");
    }
  }, [noteId, returnTo, router]);

  const heading = !configured
    ? "Create a note PIN"
    : action === "unlock"
      ? "Unlock note"
      : "Lock note";
  const description = !configured
    ? "Create a 4–8 digit PIN. You’ll use it to access locked notes."
    : action === "unlock"
      ? "Enter your PIN to open this note."
      : "Confirm your PIN to protect this note.";

  if (loading)
    return (
      <View style={[styles.screen, { backgroundColor: theme.background }]} />
    );

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: theme.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar
        barStyle={theme.mode === "dark" ? "light-content" : "dark-content"}
      />
      <View
        style={[
          styles.content,
          { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() =>
            action === "unlock" ? router.dismissTo(returnTo) : router.back()
          }
          style={styles.back}
        >
          <ArrowLeft size={22} color={theme.icon} />
        </Pressable>
        <View style={styles.center}>
          <View
            style={[
              styles.iconWrap,
              { backgroundColor: theme.surface, borderColor: theme.hairline },
            ]}
          >
            <LockKeyhole size={28} color={theme.accent} strokeWidth={1.8} />
          </View>
          <Text style={[styles.title, { color: theme.text }]}>{heading}</Text>
          <Text style={[styles.description, { color: theme.secondaryText }]}>
            {description}
          </Text>
          <TextInput
            value={pin}
            onChangeText={(value) =>
              setPin(value.replace(/\D/g, "").slice(0, 8))
            }
            keyboardType="number-pad"
            secureTextEntry
            maxLength={8}
            placeholder="Enter PIN"
            placeholderTextColor={theme.secondaryText}
            selectionColor={theme.accent}
            style={[
              styles.input,
              {
                color: theme.text,
                backgroundColor: theme.surface,
                borderColor: theme.hairline,
              },
            ]}
          />
          {!configured ? (
            <TextInput
              value={confirmation}
              onChangeText={(value) =>
                setConfirmation(value.replace(/\D/g, "").slice(0, 8))
              }
              keyboardType="number-pad"
              secureTextEntry
              maxLength={8}
              placeholder="Confirm PIN"
              placeholderTextColor={theme.secondaryText}
              selectionColor={theme.accent}
              style={[
                styles.input,
                {
                  color: theme.text,
                  backgroundColor: theme.surface,
                  borderColor: theme.hairline,
                },
              ]}
            />
          ) : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable
            accessibilityRole="button"
            onPress={submit}
            style={({ pressed }) => [
              styles.submit,
              { backgroundColor: theme.accent, opacity: pressed ? 0.78 : 1 },
            ]}
          >
            <Text style={styles.submitText}>
              {!configured
                ? "Create PIN & lock"
                : action === "unlock"
                  ? "Unlock with PIN"
                  : "Lock note"}
            </Text>
          </Pressable>
          {configured && action === "unlock" && biometricAvailable ? (
            <Pressable
              accessibilityRole="button"
              onPress={unlockWithBiometrics}
              style={({ pressed }) => [
                styles.biometricButton,
                { borderColor: theme.hairline, opacity: pressed ? 0.6 : 1 },
              ]}
            >
              <Fingerprint size={19} color={theme.icon} strokeWidth={1.8} />
              <Text style={[styles.biometricText, { color: theme.text }]}>
                {biometricLabel}
              </Text>
            </Pressable>
          ) : null}
          <Text style={[styles.note, { color: theme.secondaryText }]}>
            The PIN is stored securely on this device. Database encryption for
            note content is a separate future task.
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 24 },
  back: { width: 44, height: 44, justifyContent: "center" },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 48,
  },
  iconWrap: {
    width: 68,
    height: 68,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  title: { fontSize: 24, fontWeight: "650", letterSpacing: -0.6 },
  description: {
    maxWidth: 280,
    marginTop: 9,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  input: {
    width: "100%",
    height: 54,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 13,
    marginTop: 22,
    paddingHorizontal: 16,
    fontSize: 18,
    letterSpacing: 5,
    textAlign: "center",
  },
  error: { marginTop: 10, color: "#C74740", fontSize: 13 },
  submit: {
    width: "100%",
    minHeight: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 22,
  },
  submitText: { color: "#FFFFFF", fontSize: 15, fontWeight: "600" },
  biometricButton: {
    width: "100%",
    minHeight: 50,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    marginTop: 10,
  },
  biometricText: { fontSize: 14, fontWeight: "600" },
  note: { marginTop: 18, fontSize: 11, lineHeight: 16, textAlign: "center" },
});
