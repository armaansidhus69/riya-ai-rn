import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import * as LocalAuthentication from "expo-local-authentication";
import { Lock, Delete, Fingerprint } from "lucide-react-native";
import { AI_FONTS, AI_UI } from "../theme";
import { soundFX } from "../utils/audio";
import { logger } from "../utils/logger";

interface Props {
  expectedPin: string;
  onUnlock: () => void;
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];

export const PinLockScreen: React.FC<Props> = ({ expectedPin, onUnlock }) => {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [bioAvailable, setBioAvailable] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const hasHw = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        setBioAvailable(hasHw && enrolled);
      } catch {
        setBioAvailable(false);
      }
    })();
  }, []);

  const handleBiometric = async () => {
    try {
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: "Unlock Riya AI",
        fallbackLabel: "Use PIN",
      });
      if (res.success) {
        logger.info("security.biometric_unlock_success");
        soundFX.playSuccess(true);
        onUnlock();
      } else {
        logger.warn("security.biometric_unlock_failed");
      }
    } catch (err) {
      logger.warn("security.biometric_error", undefined, { err });
    }
  };

  const handlePress = (key: string) => {
    if (!key) return;
    if (key === "del") {
      setPin((prev) => prev.slice(0, -1));
      setError(false);
      return;
    }
    if (pin.length >= 4) return;
    const next = pin + key;
    setPin(next);
    setError(false);

    if (next.length === 4) {
      if (next === expectedPin) {
        logger.info("security.pin_unlock_success");
        soundFX.playSuccess(true);
        setPin("");
        onUnlock();
      } else {
        logger.warn("security.pin_unlock_failed");
        soundFX.playError(true);
        setError(true);
        setTimeout(() => setPin(""), 450);
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.badge}>
        <Lock size={26} strokeWidth={1.8} color={AI_UI.text} />
      </View>
      <Text style={styles.title}>RIYA AI LOCKED</Text>
      <Text style={styles.sub}>Enter 4-digit PIN to unlock</Text>

      <View style={styles.dotsRow}>
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={[
              styles.dot,
              pin.length > i && styles.dotFilled,
              error && styles.dotError,
            ]}
          />
        ))}
      </View>

      {error && <Text style={styles.errText}>Incorrect PIN. Try again.</Text>}

      <View style={styles.grid}>
        {KEYS.map((k, idx) => (
          <TouchableOpacity
            key={idx}
            style={[styles.keyBtn, !k && styles.keyEmpty]}
            disabled={!k}
            onPress={() => handlePress(k)}
          >
            {k === "del" ? (
              <Delete size={22} strokeWidth={1.8} color={AI_UI.text} />
            ) : (
              <Text style={styles.keyText}>{k}</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {bioAvailable ? (
        <TouchableOpacity style={styles.bioBtn} onPress={handleBiometric}>
          <Fingerprint size={20} strokeWidth={1.8} color={AI_UI.primaryText} />
          <Text style={styles.bioText}>Unlock with Biometrics</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AI_UI.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  badge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: AI_UI.panel,
    borderWidth: 1,
    borderColor: AI_UI.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    color: AI_UI.text,
    fontSize: 20,
    fontFamily: AI_FONTS.bold,
    letterSpacing: 1.5,
  },
  sub: {
    color: AI_UI.muted,
    fontSize: 13,
    fontFamily: AI_FONTS.regular,
    marginTop: 4,
    marginBottom: 24,
  },
  dotsRow: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 14,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: AI_UI.border,
  },
  dotFilled: {
    backgroundColor: AI_UI.primaryBg,
    borderColor: AI_UI.primaryBg,
  },
  dotError: {
    backgroundColor: AI_UI.danger,
    borderColor: AI_UI.danger,
  },
  errText: {
    color: AI_UI.danger,
    fontSize: 12,
    fontFamily: AI_FONTS.regular,
    marginBottom: 10,
  },
  grid: {
    width: 260,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 14,
    marginTop: 14,
  },
  keyBtn: {
    width: 74,
    height: 62,
    borderRadius: 18,
    backgroundColor: AI_UI.cardBg,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  keyEmpty: {
    backgroundColor: "transparent",
    borderColor: "transparent",
  },
  keyText: {
    color: AI_UI.text,
    fontSize: 22,
    fontFamily: AI_FONTS.semi,
  },
  bioBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: AI_UI.primaryBg,
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 22,
  },
  bioText: {
    color: AI_UI.primaryText,
    fontSize: 14,
    fontFamily: AI_FONTS.semi,
  },
});
