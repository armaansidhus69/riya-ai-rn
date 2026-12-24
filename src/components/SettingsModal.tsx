import React from "react";
import {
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
import { THEME } from "../theme";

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
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <Text style={styles.title}>Settings</Text>
            <TouchableOpacity onPress={onClose}>
              <X size={22} color={THEME.text} />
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
              {MODES.map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[
                    styles.modePill,
                    settings.personalityMode === m && styles.modePillActive,
                  ]}
                  onPress={() => onUpdateSettings({ personalityMode: m })}
                >
                  <Text
                    style={[
                      styles.modeText,
                      settings.personalityMode === m && styles.modeTextActive,
                    ]}
                  >
                    {m}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionLabel}>AI Model</Text>
            <View style={styles.modeRow}>
              {MODELS.map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.modePill, settings.model === m && styles.modePillActive]}
                  onPress={() => onUpdateSettings({ model: m })}
                >
                  <Text style={[styles.modeText, settings.model === m && styles.modeTextActive]}>
                    {m}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionLabel}>Speech Rate</Text>
            <View style={styles.modeRow}>
              {RATES.map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[styles.modePill, settings.speechRate === r && styles.modePillActive]}
                  onPress={() => onUpdateSettings({ speechRate: r })}
                >
                  <Text style={[styles.modeText, settings.speechRate === r && styles.modeTextActive]}>
                    {r}x
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Auto-Speak Replies</Text>
              <Switch
                value={settings.autoSpeak}
                onValueChange={(v) => onUpdateSettings({ autoSpeak: v })}
                trackColor={{ false: THEME.border, true: THEME.cyan }}
              />
            </View>

            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Haptic Sound FX</Text>
              <Switch
                value={settings.soundEffects}
                onValueChange={(v) => onUpdateSettings({ soundEffects: v })}
                trackColor={{ false: THEME.border, true: THEME.cyan }}
              />
            </View>

            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>PIN Lock Screen (Default: 0000)</Text>
              <Switch
                value={settings.pinLockEnabled}
                onValueChange={(v) => onUpdateSettings({ pinLockEnabled: v })}
                trackColor={{ false: THEME.border, true: THEME.cyan }}
              />
            </View>

            <TouchableOpacity style={styles.signOutBtn} onPress={onSignOut}>
              <LogOut size={18} color={THEME.rose} />
              <Text style={styles.signOutText}>Sign Out</Text>
            </TouchableOpacity>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: THEME.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: THEME.border,
    maxHeight: "82%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  title: { color: THEME.text, fontSize: 18, fontWeight: "700" },
  body: { padding: 18, gap: 16 },
  accountText: { color: THEME.textMuted, fontSize: 13 },
  sectionLabel: { color: THEME.text, fontSize: 14, fontWeight: "700" },
  modeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  modePill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: THEME.bg,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  modePillActive: { borderColor: THEME.cyan, backgroundColor: THEME.cyanSoft },
  modeText: { color: THEME.textMuted, fontSize: 13, textTransform: "capitalize" },
  modeTextActive: { color: THEME.cyan, fontWeight: "700" },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
  toggleLabel: { color: THEME.text, fontSize: 15 },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.4)",
    borderRadius: 12,
    paddingVertical: 12,
    marginTop: 8,
  },
  signOutText: { color: THEME.rose, fontWeight: "700", fontSize: 14 },
});
