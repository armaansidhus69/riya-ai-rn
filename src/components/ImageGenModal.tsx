import React, { useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Sparkles, X } from "lucide-react-native";
import { AI_FONTS, AI_UI, useEntranceAnimation } from "../theme";
import { getApiUrl } from "../config";
import { maybeAuthedFetch } from "../utils/auth";
import { createRequestId, logger } from "../utils/logger";

interface Props {
  visible: boolean;
  defaultSize?: "1K" | "2K" | "4K";
  onClose: () => void;
  onImageGenerated: (prompt: string, imageUrl: string) => void;
}

const SIZES: ("1K" | "2K" | "4K")[] = ["1K", "2K", "4K"];

export const ImageGenModal: React.FC<Props> = ({
  visible,
  defaultSize = "2K",
  onClose,
  onImageGenerated,
}) => {
  const entrance = useEntranceAnimation(visible);
  const [prompt, setPrompt] = useState("");
  const [size, setSize] = useState<"1K" | "2K" | "4K">(defaultSize);
  const [loading, setLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setError(null);
    setImageUrl(null);
    const requestId = createRequestId();
    try {
      const data = await maybeAuthedFetch(
        getApiUrl("/api/generate-image"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: trimmed, size }),
        },
        requestId
      );
      const url = data?.imageUrl || data?.url;
      if (!url) {
        throw new Error("No image URL returned from server.");
      }
      setImageUrl(url);
      logger.info("image_gen.success", { size }, { requestId });
    } catch (err: any) {
      logger.error("image_gen.failed", err, { size }, { requestId });
      setError(err?.message || "Failed to generate image.");
    } finally {
      setLoading(false);
    }
  };

  const handleInsert = () => {
    if (!imageUrl) return;
    onImageGenerated(prompt.trim(), imageUrl);
    setPrompt("");
    setImageUrl(null);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Animated.View style={[styles.dialog, entrance]}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={styles.header}>
              <View style={styles.titleRow}>
                <Sparkles size={17} strokeWidth={1.8} color={AI_UI.accentBlue} />
                <Text style={styles.title}>Generate Image</Text>
              </View>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Close image generator"
                onPress={onClose}
              >
                <X size={20} strokeWidth={1.8} color={AI_UI.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Describe the image..."
              placeholderTextColor={AI_UI.muted}
              multiline
              value={prompt}
              onChangeText={setPrompt}
            />

            <View style={styles.sizeRow}>
              {SIZES.map((s) => {
                const active = size === s;
                return (
                  <TouchableOpacity
                    key={s}
                    style={[styles.sizePill, active && styles.sizePillActive]}
                    onPress={() => setSize(s)}
                  >
                    <Text style={[styles.sizeText, active && styles.sizeTextActive]}>{s}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            {imageUrl ? (
              <View style={styles.previewWrap}>
                <Image source={{ uri: imageUrl }} style={styles.preview} resizeMode="cover" />
                <TouchableOpacity style={styles.primaryBtn} onPress={handleInsert}>
                  <Text style={styles.primaryBtnText}>Send to Chat</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.primaryBtn, (!prompt.trim() || loading) && { opacity: 0.5 }]}
                disabled={!prompt.trim() || loading}
                onPress={handleGenerate}
              >
                {loading ? (
                  <ActivityIndicator color={AI_UI.primaryText} />
                ) : (
                  <Text style={styles.primaryBtnText}>Generate ({size})</Text>
                )}
              </TouchableOpacity>
            )}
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
    justifyContent: "center",
    padding: 20,
  },
  dialog: {
    backgroundColor: AI_UI.dialogBg,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: AI_UI.border,
    padding: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { color: AI_UI.text, fontSize: 18, fontFamily: AI_FONTS.bold },
  input: {
    backgroundColor: AI_UI.pillBg,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
    borderRadius: 16,
    color: AI_UI.text,
    fontFamily: AI_FONTS.regular,
    padding: 14,
    minHeight: 88,
    textAlignVertical: "top",
    fontSize: 14,
    marginBottom: 12,
  },
  sizeRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  sizePill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: AI_UI.pillBg,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
    alignItems: "center",
  },
  sizePillActive: {
    backgroundColor: AI_UI.pillActiveBg,
    borderColor: AI_UI.pillActiveBg,
  },
  sizeText: { color: AI_UI.mutedGlass, fontSize: 13, fontFamily: AI_FONTS.semi },
  sizeTextActive: { color: AI_UI.pillActiveText },
  errorText: { color: AI_UI.danger, fontSize: 12, fontFamily: AI_FONTS.regular, marginBottom: 10 },
  previewWrap: { gap: 12 },
  preview: {
    width: "100%",
    height: 210,
    borderRadius: 16,
    backgroundColor: AI_UI.cardBg,
  },
  primaryBtn: {
    backgroundColor: AI_UI.primaryBg,
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: "center",
  },
  primaryBtnText: { color: AI_UI.primaryText, fontFamily: AI_FONTS.semi, fontSize: 14 },
});
