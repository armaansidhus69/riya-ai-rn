import React, { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { FileText, Upload, MessageSquare } from "lucide-react-native";
import { AI_FONTS, AI_UI } from "../theme";
import { getApiUrl } from "../config";
import { maybeAuthedFetch } from "../utils/auth";
import { createRequestId, logger } from "../utils/logger";

interface Props {
  onAskInChat: (prompt: string) => void;
}

export const WebDocsView: React.FC<Props> = ({ onAskInChat }) => {
  const [fileName, setFileName] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePickAndSummarize = async () => {
    setError(null);
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ["text/*", "application/pdf", "application/json"],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.length) return;

      const asset = picked.assets[0];
      setFileName(asset.name);
      setSummary(null);
      setLoading(true);

      let snippet = "";
      try {
        const res = await fetch(asset.uri);
        const rawText = await res.text();
        snippet = rawText.slice(0, 6000);
      } catch {
        snippet = `File: ${asset.name} (${asset.mimeType || "document"}, ${asset.size || 0} bytes)`;
      }

      const requestId = createRequestId();
      const data = await maybeAuthedFetch(
        getApiUrl("/api/chat"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: `Summarize the following document "${asset.name}" in clear bullet points:\n\n${snippet}`,
            history: [],
          }),
        },
        requestId
      );

      setSummary(data?.reply || data?.text || "No summary returned.");
      logger.info("docs.summarized", { mimeType: asset.mimeType }, { requestId });
    } catch (err: any) {
      logger.error("docs.summarize_failed", err);
      setError(err?.message || "Failed to summarize document.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.card}>
        <View style={styles.titleRow}>
          <FileText size={18} strokeWidth={1.8} color={AI_UI.accentBlue} />
          <Text style={styles.title}>Document Summarizer</Text>
        </View>
        <Text style={styles.sub}>
          Pick a text, Markdown, JSON, or PDF file to summarize with Riya AI.
        </Text>

        <TouchableOpacity
          style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
          disabled={loading}
          onPress={handlePickAndSummarize}
        >
          {loading ? (
            <ActivityIndicator color={AI_UI.primaryText} />
          ) : (
            <>
              <Upload size={17} strokeWidth={1.8} color={AI_UI.primaryText} />
              <Text style={styles.primaryBtnText}>Pick & Summarize File</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {summary ? (
        <View style={styles.card}>
          {fileName ? <Text style={styles.fileLabel}>{fileName}</Text> : null}
          <Text selectable style={styles.summaryText}>
            {summary}
          </Text>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() =>
              onAskInChat(
                `Based on "${fileName || "this document"}":\n${summary.slice(0, 1200)}\n\nExplain the key action items.`
              )
            }
          >
            <MessageSquare size={16} strokeWidth={1.8} color={AI_UI.primaryText} />
            <Text style={styles.primaryBtnText}>Ask in Chat</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  content: { padding: 14, gap: 14, paddingBottom: 110 },
  card: {
    backgroundColor: AI_UI.cardBg,
    borderRadius: 18,
    borderCurve: "continuous",
    padding: 16,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
    gap: 10,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { color: AI_UI.text, fontSize: 16, fontFamily: AI_FONTS.bold },
  sub: { color: AI_UI.muted, fontSize: 13, fontFamily: AI_FONTS.regular, lineHeight: 19 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: AI_UI.primaryBg,
    borderRadius: 999,
    paddingVertical: 12,
    marginTop: 4,
  },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: AI_UI.primaryBg,
    borderRadius: 999,
    paddingVertical: 11,
    marginTop: 6,
  },
  primaryBtnText: { color: AI_UI.primaryText, fontFamily: AI_FONTS.semi, fontSize: 14 },
  fileLabel: { color: AI_UI.accentBlue, fontSize: 12, fontFamily: AI_FONTS.semi },
  summaryText: { color: AI_UI.textSoft, fontSize: 14, fontFamily: AI_FONTS.regular, lineHeight: 21 },
  errorText: { color: AI_UI.danger, fontSize: 13, fontFamily: AI_FONTS.regular, paddingHorizontal: 4 },
});
