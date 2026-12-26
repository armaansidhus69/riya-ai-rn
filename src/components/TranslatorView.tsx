import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { Languages, Volume2, Copy } from "lucide-react-native";
import { AI_FONTS, AI_UI } from "../theme";
import { getApiUrl } from "../config";
import { maybeAuthedFetch } from "../utils/auth";
import { SpeechController } from "../utils/audio";
import { createRequestId, logger } from "../utils/logger";

const TARGET_LANGS = ["Punjabi", "Hindi", "English", "Spanish", "French"];

export const TranslatorView: React.FC = () => {
  const [sourceText, setSourceText] = useState("");
  const [targetLang, setTargetLang] = useState("Punjabi");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleTranslate = async () => {
    const trimmed = sourceText.trim();
    if (!trimmed) return;
    setLoading(true);
    setResult("");
    const requestId = createRequestId();
    try {
      const data = await maybeAuthedFetch(
        getApiUrl("/api/chat"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: `Translate the following text to ${targetLang}. Reply ONLY with the translation:\n\n${trimmed}`,
            history: [],
          }),
        },
        requestId
      );
      setResult(data?.reply || data?.text || "No translation returned.");
    } catch (err: any) {
      logger.error("translator.request_failed", err, { targetLang }, { requestId });
      setResult(`Translation error: ${err?.message || "Failed"}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    await Clipboard.setStringAsync(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.label}>Text to translate</Text>
      <TextInput
        style={styles.textArea}
        multiline
        placeholder="Type or paste text..."
        placeholderTextColor={AI_UI.muted}
        value={sourceText}
        onChangeText={setSourceText}
      />

      <Text style={styles.label}>Target language</Text>
      <View style={styles.langRow}>
        {TARGET_LANGS.map((lang) => {
          const active = targetLang === lang;
          return (
            <TouchableOpacity
              key={lang}
              style={[styles.langPill, active && styles.langPillActive]}
              onPress={() => setTargetLang(lang)}
            >
              <Text style={[styles.langText, active && styles.langTextActive]}>{lang}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        style={[styles.btn, loading && { opacity: 0.6 }]}
        onPress={handleTranslate}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color={AI_UI.primaryText} />
        ) : (
          <>
            <Languages size={18} strokeWidth={1.8} color={AI_UI.primaryText} />
            <Text style={styles.btnText}>Translate to {targetLang}</Text>
          </>
        )}
      </TouchableOpacity>

      {!!result && (
        <View style={styles.resultCard}>
          <Text selectable style={styles.resultText}>
            {result}
          </Text>
          <View style={styles.resultActions}>
            <TouchableOpacity style={styles.actionBtn} onPress={() => SpeechController.speak(result)}>
              <Volume2 size={16} strokeWidth={1.8} color={AI_UI.accentBlue} />
              <Text style={styles.actionText}>Speak</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
              <Copy size={16} strokeWidth={1.8} color={AI_UI.accentBlue} />
              <Text style={styles.actionText}>{copied ? "Copied!" : "Copy"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  content: { padding: 14, gap: 12, paddingBottom: 110 },
  label: { color: AI_UI.mutedGlass, fontSize: 12, fontFamily: AI_FONTS.semi },
  textArea: {
    backgroundColor: AI_UI.cardBg,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
    borderRadius: 18,
    color: AI_UI.text,
    fontFamily: AI_FONTS.regular,
    padding: 14,
    minHeight: 110,
    textAlignVertical: "top",
    fontSize: 15,
  },
  langRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  langPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: AI_UI.pillBg,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
  },
  langPillActive: { borderColor: AI_UI.pillActiveBg, backgroundColor: AI_UI.pillActiveBg },
  langText: { color: AI_UI.mutedGlass, fontSize: 13, fontFamily: AI_FONTS.medium },
  langTextActive: { color: AI_UI.pillActiveText, fontFamily: AI_FONTS.semi },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: AI_UI.primaryBg,
    borderRadius: 999,
    paddingVertical: 13,
  },
  btnText: { color: AI_UI.primaryText, fontFamily: AI_FONTS.semi, fontSize: 15 },
  resultCard: {
    backgroundColor: AI_UI.cardBg,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
    gap: 10,
  },
  resultText: { color: AI_UI.textSoft, fontSize: 15, fontFamily: AI_FONTS.regular, lineHeight: 22 },
  resultActions: { flexDirection: "row", gap: 16 },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  actionText: { color: AI_UI.accentBlue, fontSize: 13, fontFamily: AI_FONTS.semi },
});
