import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Menu, PhoneCall, Settings, Sparkles, Volume2, VolumeX } from "lucide-react-native";
import { AI_FONTS, AI_UI } from "../theme";
import type { RayiPersonalityMode } from "../types";

interface Props {
  personalityMode: RayiPersonalityMode;
  autoSpeak: boolean;
  isSpeaking: boolean;
  onToggleAutoSpeak: () => void;
  onOpenCall: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
}

export const HeaderHUD: React.FC<Props> = ({
  personalityMode,
  autoSpeak,
  isSpeaking,
  onToggleAutoSpeak,
  onOpenCall,
  onOpenHistory,
  onOpenSettings,
}) => {
  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.iconBtn}
        accessibilityRole="button"
        accessibilityLabel="Open chat history"
        onPress={onOpenHistory}
      >
        <Menu size={19} strokeWidth={1.8} color={AI_UI.text} />
      </TouchableOpacity>

      <View style={styles.center}>
        <View style={styles.titleRow}>
          <Sparkles size={15} strokeWidth={1.8} color={AI_UI.accentBlue} />
          <Text style={styles.title}>RIYA AI</Text>
          {isSpeaking && <View style={styles.pulseDot} />}
        </View>
        <Text style={styles.badge}>{personalityMode.toUpperCase()} MODE</Text>
      </View>

      <View style={styles.rightRow}>
        <TouchableOpacity
          style={styles.iconBtn}
          accessibilityRole="button"
          accessibilityLabel="Start live voice call"
          onPress={onOpenCall}
        >
          <PhoneCall size={18} strokeWidth={1.8} color={AI_UI.accentBlue} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.iconBtn}
          accessibilityRole="button"
          accessibilityLabel={autoSpeak ? "Mute auto-speak" : "Enable auto-speak"}
          onPress={onToggleAutoSpeak}
        >
          {autoSpeak ? (
            <Volume2 size={19} strokeWidth={1.8} color={AI_UI.text} />
          ) : (
            <VolumeX size={19} strokeWidth={1.8} color={AI_UI.muted} />
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.iconBtn}
          accessibilityRole="button"
          accessibilityLabel="Open settings"
          onPress={onOpenSettings}
        >
          <Settings size={19} strokeWidth={1.8} color={AI_UI.text} />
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
    backgroundColor: AI_UI.footerBg,
    borderBottomWidth: 1,
    borderBottomColor: AI_UI.hairline,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: AI_UI.panel,
    borderWidth: 1,
    borderColor: AI_UI.border,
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
    color: AI_UI.text,
    fontSize: 16,
    fontFamily: AI_FONTS.bold,
    letterSpacing: 1.2,
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: AI_UI.accentPink,
  },
  badge: {
    color: AI_UI.mutedGlass,
    fontSize: 10,
    fontFamily: AI_FONTS.semi,
    letterSpacing: 0.9,
    marginTop: 2,
  },
  rightRow: {
    flexDirection: "row",
    gap: 6,
  },
});
