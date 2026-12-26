import React, { useEffect, useState } from "react";
import {
  Animated,
  Modal,
  Pressable,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Switch,
  StyleSheet,
  ScrollView,
} from "react-native";
import { X, LogOut } from "lucide-react-native";
import type { DeviceSettings, RayiPersonalityMode } from "../types";
import { AI_FONTS, AI_UI, useEntranceAnimation } from "../theme";
import {
  getCustomBackendUrl,
  getCustomGeminiApiKey,
  setCustomBackendUrl,
  setCustomGeminiApiKey,
} from "../config";
import { fetchGeminiModels } from "../utils/geminiDirect";
import { logger } from "../utils/logger";

interface Props {
  visible: boolean;
  settings: DeviceSettings;
  userEmail?: string | null;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<DeviceSettings>) => void;
  onSignOut: () => void;
}

const MODES: RayiPersonalityMode[] = ["friendly", "chill", "professional", "savage", "comfort"];
const DEFAULT_MODELS: string[] = [
  "gemini-3.8-flash",
  "gemini-3.7-flash",
  "gemini-3.1-pro-preview",
  "gemini-2.5-flash",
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
  const [newPin, setNewPin] = useState("");
  const [pinMsg, setPinMsg] = useState<string | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [backendUrlInput, setBackendUrlInput] = useState("");
  const [apiMsg, setApiMsg] = useState<string | null>(null);
  const [availableModels, setAvailableModels] = useState<string[]>(DEFAULT_MODELS);
  const [modelSearch, setModelSearch] = useState("");
  const [fetchingModels, setFetchingModels] = useState(false);

  useEffect(() => {
    if (visible) {
      setApiKeyInput(getCustomGeminiApiKey());
      setBackendUrlInput(getCustomBackendUrl());
      setApiMsg(null);
    }
  }, [visible]);

  const handleSaveApiConfig = async () => {
    await Promise.all([
      setCustomGeminiApiKey(apiKeyInput),
      setCustomBackendUrl(backendUrlInput),
    ]);
    setApiMsg("API & Server settings saved.");
    setTimeout(() => setApiMsg(null), 2000);
  };

  const handleFetchModels = async () => {
    setFetchingModels(true);
    setApiMsg(null);
    try {
      const models = await fetchGeminiModels(apiKeyInput);
      setAvailableModels(models);
      await setCustomGeminiApiKey(apiKeyInput);
      setApiMsg(`Loaded ${models.length} models from your API key.`);
    } catch (err: any) {
      setApiMsg(err?.message || "Failed to fetch models.");
    } finally {
      setFetchingModels(false);
    }
  };

  const filteredModels = availableModels.filter((m) =>
    m.toLowerCase().includes(modelSearch.trim().toLowerCase())
  );

  const handleSavePin = () => {
    if (!/^\d{4}$/.test(newPin)) {
      setPinMsg("PIN must be exactly 4 digits.");
      return;
    }
    onUpdateSettings({ pinCode: newPin });
    logger.info("security.pin_changed");
    setNewPin("");
    setPinMsg("PIN updated.");
    setTimeout(() => setPinMsg(null), 2000);
  };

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

              <Text style={styles.sectionLabel}>AI Model ({filteredModels.length})</Text>
              {availableModels.length > 6 ? (
                <TextInput
                  style={styles.pinInput}
                  placeholder="Search models (e.g. flash, pro, 3.8)..."
                  placeholderTextColor={AI_UI.muted}
                  autoCapitalize="none"
                  value={modelSearch}
                  onChangeText={setModelSearch}
                />
              ) : null}
              <View style={styles.modeRow}>
                {filteredModels.slice(0, 24).map((m) => {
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
                <Text style={styles.toggleLabel}>PIN Lock Screen</Text>
                <Switch
                  value={settings.pinLockEnabled}
                  onValueChange={(v) => onUpdateSettings({ pinLockEnabled: v })}
                  trackColor={{ false: AI_UI.pillBg, true: AI_UI.accentBlue }}
                  thumbColor={AI_UI.primaryBg}
                />
              </View>

              {settings.pinLockEnabled ? (
                <View style={styles.pinRow}>
                  <TextInput
                    style={styles.pinInput}
                    placeholder="New 4-digit PIN"
                    placeholderTextColor={AI_UI.muted}
                    keyboardType="number-pad"
                    secureTextEntry
                    maxLength={4}
                    value={newPin}
                    onChangeText={setNewPin}
                  />
                  <TouchableOpacity style={styles.pinSaveBtn} onPress={handleSavePin}>
                    <Text style={styles.pinSaveText}>Save PIN</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
              {pinMsg ? <Text style={styles.pinMsg}>{pinMsg}</Text> : null}

              <Text style={styles.sectionLabel}>Your API Key & Server</Text>
              <TextInput
                style={styles.pinInput}
                placeholder="Custom Gemini API Key (optional)"
                placeholderTextColor={AI_UI.muted}
                secureTextEntry
                autoCapitalize="none"
                value={apiKeyInput}
                onChangeText={setApiKeyInput}
              />
              <TextInput
                style={styles.pinInput}
                placeholder="Custom Backend URL (default: Render)"
                placeholderTextColor={AI_UI.muted}
                autoCapitalize="none"
                keyboardType="url"
                value={backendUrlInput}
                onChangeText={setBackendUrlInput}
              />
              <TouchableOpacity style={styles.saveConfigBtn} onPress={handleSaveApiConfig}>
                <Text style={styles.pinSaveText}>Save API & Server</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.fetchBtn, fetchingModels && { opacity: 0.6 }]}
                disabled={fetchingModels}
                onPress={handleFetchModels}
              >
                <Text style={styles.fetchBtnText}>
                  {fetchingModels ? "Fetching Models..." : "Fetch Models from API Key"}
                </Text>
              </TouchableOpacity>
              {apiMsg ? <Text style={styles.pinMsg}>{apiMsg}</Text> : null}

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
  pinRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  pinInput: {
    flex: 1,
    backgroundColor: AI_UI.pillBg,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
    borderRadius: 14,
    color: AI_UI.text,
    fontFamily: AI_FONTS.regular,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  pinSaveBtn: {
    backgroundColor: AI_UI.primaryBg,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  pinSaveText: { color: AI_UI.primaryText, fontFamily: AI_FONTS.semi, fontSize: 13 },
  saveConfigBtn: {
    backgroundColor: AI_UI.primaryBg,
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: "center",
  },
  fetchBtn: {
    backgroundColor: AI_UI.pillBg,
    borderWidth: 1,
    borderColor: AI_UI.border,
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: "center",
  },
  fetchBtnText: { color: AI_UI.textSoft, fontFamily: AI_FONTS.medium, fontSize: 13 },
  pinMsg: { color: AI_UI.accentBlue, fontSize: 12, fontFamily: AI_FONTS.medium },
});
