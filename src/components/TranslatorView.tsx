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
import { THEME } from "../theme";
import { getApiUrl } from "../config";
import { maybeAuthedFetch } from "../utils/auth";
import { SpeechController } from "../utils/audio";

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
    try {
      const data = await maybeAuthedFetch(getApiUrl("/api/chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: `Translate the following text to ${targetLang}. Reply ONLY with the translation:\n\n${trimmed}`,
          history: [],
        }),
      });
      setResult(data?.reply || data?.text || "No translation returned.");
    } catch (err: any) {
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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Text to translate</Text>
      <TextInput
        style={styles.textArea}
        multiline
        placeholder="Type or paste text..."
        placeholderTextColor={THEME.textDim}
        value={sourceText}
        onChangeText={setSourceText}
      />

      <Text style={styles.label}>Target language</Text>
      <View style={styles.langRow}>
        {TARGET_LANGS.map((lang) => (
          <TouchableOpacity
            key={lang}
            style={[styles.langPill, targetLang === lang && styles.langPillActive]}
            onPress={() => setTargetLang(lang)}
          >
            <Text style={[styles.langText, targetLang === lang && styles.langTextActive]}>
              {lang}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.btn, loading && { opacity: 0.6 }]}
        onPress={handleTranslate}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#030712" />
        ) : (
          <>
            <Languages size={18} color="#030712" />
            <Text style={styles.btnText}>Translate to {targetLang}</Text>
          </>
        )}
      </TouchableOpacity>

      {!!result && (
        <View style={styles.resultCard}>
          <Text style={styles.resultText}>{result}</Text>
          <View style={styles.resultActions}>
            <TouchableOpacity style={styles.actionBtn} onPress={() => SpeechController.speak(result)}>
              <Volume2 size={16} color={THEME.cyan} />
              <Text style={styles.actionText}>Speak</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
              <Copy size={16} color={THEME.cyan} />
              <Text style={styles.actionText}>{copied ? "Copied!" : "Copy"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  content: { padding: 14, gap: 12 },
  label: { color: THEME.textMuted, fontSize: 12, fontWeight: "700" },
  textArea: {
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 14,
    color: THEME.text,
    padding: 14,
    minHeight: 110,
    textAlignVertical: "top",
    fontSize: 15,
  },
  langRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  langPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  langPillActive: { borderColor: THEME.cyan, backgroundColor: THEME.cyanSoft },
  langText: { color: THEME.textMuted, fontSize: 13, fontWeight: "600" },
  langTextActive: { color: THEME.cyan },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: THEME.cyan,
    borderRadius: 12,
    paddingVertical: 13,
  },
  btnText: { color: "#030712", fontWeight: "700", fontSize: 15 },
  resultCard: {
    backgroundColor: THEME.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 10,
  },
  resultText: { color: THEME.text, fontSize: 15, lineHeight: 22 },
  resultActions: { flexDirection: "row", gap: 16 },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  actionText: { color: THEME.cyan, fontSize: 13, fontWeight: "600" },
});
