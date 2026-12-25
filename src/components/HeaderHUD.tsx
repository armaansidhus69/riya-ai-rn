import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Menu, Settings, Sparkles, Volume2, VolumeX } from "lucide-react-native";
import { THEME } from "../theme";
import type { RayiPersonalityMode } from "../types";

interface Props {
  personalityMode: RayiPersonalityMode;
  autoSpeak: boolean;
  isSpeaking: boolean;
  onToggleAutoSpeak: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
}

export const HeaderHUD: React.FC<Props> = ({
  personalityMode,
  autoSpeak,
  isSpeaking,
  onToggleAutoSpeak,
  onOpenHistory,
  onOpenSettings,
}) => {
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.iconBtn} onPress={onOpenHistory}>
        <Menu size={20} color={THEME.text} />
      </TouchableOpacity>

      <View style={styles.center}>
        <View style={styles.titleRow}>
          <Sparkles size={16} color={THEME.cyan} />
          <Text style={styles.title}>RIYA AI</Text>
          {isSpeaking && <View style={styles.pulseDot} />}
        </View>
        <Text style={styles.badge}>{personalityMode.toUpperCase()} MODE</Text>
      </View>

      <View style={styles.rightRow}>
        <TouchableOpacity style={styles.iconBtn} onPress={onToggleAutoSpeak}>
          {autoSpeak ? (
            <Volume2 size={20} color={THEME.cyan} />
          ) : (
            <VolumeX size={20} color={THEME.textDim} />
          )}
        </TouchableOpacity>
        <TouchableOpacity style={styles.iconBtn} onPress={onOpenSettings}>
          <Settings size={20} color={THEME.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: THEME.bg,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: THEME.surfaceAlt,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: "center",
    justifyContent: "center",
  },
  center: {
    alignItems: "center",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  title: {
    color: THEME.text,
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: THEME.emerald,
  },
  badge: {
    color: THEME.cyan,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginTop: 2,
  },
  rightRow: {
    flexDirection: "row",
    gap: 8,
  },
});
