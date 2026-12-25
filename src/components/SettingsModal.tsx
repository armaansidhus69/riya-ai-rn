import React from "react";
import {
  Animated,
  Modal,
  Pressable,
  View,
  Text,
  TouchableOpacity,
  Switch,
  StyleSheet,
  ScrollView,
} from "react-native";
import { X, LogOut } from "lucide-react-native";
import type { DeviceSettings, RayiPersonalityMode } from "../types";
import { AI_FONTS, AI_UI, useEntranceAnimation } from "../theme";

interface Props {
  visible: boolean;
  settings: DeviceSettings;
  userEmail?: string | null;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<DeviceSettings>) => void;
  onSignOut: () => void;
}

const MODES: RayiPersonalityMode[] = ["friendly", "chill", "professional", "savage", "comfort"];
const MODELS: DeviceSettings["model"][] = [
  "gemini-3.7-flash",
  "gemini-3.6-flash",
  "gemini-3.1-pro-preview",
  "gemini-3.1-flash-lite",
];
const RATES = [0.85, 1.0, 1.15, 1.3];

export const SettingsModal: React.FC<Props> = ({
  visible,
  settings,
  userEmail,
  onClose,
  onUpdateSettings,
  onSignOut,
}) => {
  const entrance = useEntranceAnimation(visible);

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Animated.View style={[styles.sheet, entrance]}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={styles.header}>
              <Text style={styles.title}>Settings</Text>
              <TouchableOpacity onPress={onClose}>
                <X size={21} strokeWidth={1.8} color={AI_UI.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.body}>
              {userEmail ? (
                <Text style={styles.accountText}>Signed in as {userEmail}</Text>
              ) : (
                <Text style={styles.accountText}>Guest / Local Session</Text>
              )}

              <Text style={styles.sectionLabel}>Personality Mode</Text>
              <View style={styles.modeRow}>
                {MODES.map((m) => {
                  const active = settings.personalityMode === m;
                  return (
                    <TouchableOpacity
                      key={m}
                      style={[styles.modePill, active && styles.modePillActive]}
                      onPress={() => onUpdateSettings({ personalityMode: m })}
                    >
                      <Text style={[styles.modeText, active && styles.modeTextActive]}>{m}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.sectionLabel}>AI Model</Text>
              <View style={styles.modeRow}>
                {MODELS.map((m) => {
                  const active = settings.model === m;
                  return (
                    <TouchableOpacity
                      key={m}
                      style={[styles.modePill, active && styles.modePillActive]}
                      onPress={() => onUpdateSettings({ model: m })}
                    >
                      <Text style={[styles.modeText, active && styles.modeTextActive]}>{m}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.sectionLabel}>Speech Rate</Text>
              <View style={styles.modeRow}>
                {RATES.map((r) => {
                  const active = settings.speechRate === r;
                  return (
                    <TouchableOpacity
                      key={r}
                      style={[styles.modePill, active && styles.modePillActive]}
                      onPress={() => onUpdateSettings({ speechRate: r })}
                    >
                      <Text style={[styles.modeText, active && styles.modeTextActive]}>{r}x</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Auto-Speak Replies</Text>
                <Switch
                  value={settings.autoSpeak}
                  onValueChange={(v) => onUpdateSettings({ autoSpeak: v })}
                  trackColor={{ false: AI_UI.pillBg, true: AI_UI.accentBlue }}
                  thumbColor={AI_UI.primaryBg}
                />
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Haptic Sound FX</Text>
                <Switch
                  value={settings.soundEffects}
                  onValueChange={(v) => onUpdateSettings({ soundEffects: v })}
                  trackColor={{ false: AI_UI.pillBg, true: AI_UI.accentBlue }}
                  thumbColor={AI_UI.primaryBg}
                />
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>PIN Lock Screen (Default: 0000)</Text>
                <Switch
                  value={settings.pinLockEnabled}
                  onValueChange={(v) => onUpdateSettings({ pinLockEnabled: v })}
                  trackColor={{ false: AI_UI.pillBg, true: AI_UI.accentBlue }}
                  thumbColor={AI_UI.primaryBg}
                />
              </View>

              <TouchableOpacity style={styles.signOutBtn} onPress={onSignOut}>
                <LogOut size={18} strokeWidth={1.8} color={AI_UI.danger} />
                <Text style={styles.signOutText}>Sign Out</Text>
              </TouchableOpacity>
            </ScrollView>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: AI_UI.backdrop,
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: AI_UI.sheetBg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: AI_UI.border,
    maxHeight: "84%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: AI_UI.hairline,
  },
  title: { color: AI_UI.text, fontSize: 18, fontFamily: AI_FONTS.bold },
  body: { padding: 18, gap: 14, paddingBottom: 32 },
  accountText: { color: AI_UI.muted, fontSize: 13, fontFamily: AI_FONTS.regular },
  sectionLabel: { color: AI_UI.text, fontSize: 14, fontFamily: AI_FONTS.semi },
  modeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  modePill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: AI_UI.pillBg,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
  },
  modePillActive: {
    borderColor: AI_UI.pillActiveBg,
    backgroundColor: AI_UI.pillActiveBg,
  },
  modeText: {
    color: AI_UI.mutedGlass,
    fontSize: 13,
    fontFamily: AI_FONTS.medium,
    textTransform: "capitalize",
  },
  modeTextActive: {
    color: AI_UI.pillActiveText,
    fontFamily: AI_FONTS.semi,
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
  toggleLabel: { color: AI_UI.textSoft, fontSize: 15, fontFamily: AI_FONTS.regular },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 105, 97, 0.35)",
    backgroundColor: "rgba(255, 105, 97, 0.08)",
    borderRadius: 999,
    paddingVertical: 13,
    marginTop: 8,
  },
  signOutText: { color: AI_UI.danger, fontFamily: AI_FONTS.semi, fontSize: 14 },
});
