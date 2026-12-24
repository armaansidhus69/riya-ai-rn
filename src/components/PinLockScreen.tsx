import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Lock, Delete } from "lucide-react-native";
import { THEME } from "../theme";
import { soundFX } from "../utils/audio";

interface Props {
  expectedPin: string;
  onUnlock: () => void;
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];

export const PinLockScreen: React.FC<Props> = ({ expectedPin, onUnlock }) => {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);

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
        soundFX.playSuccess(true);
        setPin("");
        onUnlock();
      } else {
        soundFX.playError(true);
        setError(true);
        setTimeout(() => setPin(""), 450);
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.badge}>
        <Lock size={28} color={THEME.cyan} />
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
              <Delete size={22} color={THEME.text} />
            ) : (
              <Text style={styles.keyText}>{k}</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  badge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: THEME.cyanSoft,
    borderWidth: 1,
    borderColor: "rgba(6, 182, 212, 0.35)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    color: THEME.text,
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  sub: {
    color: THEME.textMuted,
    fontSize: 13,
    marginTop: 4,
    marginBottom: 24,
  },
  dotsRow: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 14,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: THEME.border,
  },
  dotFilled: {
    backgroundColor: THEME.cyan,
    borderColor: THEME.cyan,
  },
  dotError: {
    backgroundColor: THEME.rose,
    borderColor: THEME.rose,
  },
  errText: {
    color: THEME.rose,
    fontSize: 12,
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
    borderRadius: 16,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: "center",
    justifyContent: "center",
  },
  keyEmpty: {
    backgroundColor: "transparent",
    borderColor: "transparent",
  },
  keyText: {
    color: THEME.text,
    fontSize: 22,
    fontWeight: "700",
  },
});
