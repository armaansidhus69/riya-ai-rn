import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { BlurView } from "expo-blur";
import { Send, Volume2, Square, Mic, MicOff, RotateCcw, ImagePlus } from "lucide-react-native";
import type { Message } from "../types";
import { AI_FONTS, AI_UI } from "../theme";
import { ArcReactorButton } from "./ArcReactorButton";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import { mergeTranscript } from "../hooks/speechHelpers";

interface Props {
  messages: Message[];
  isLoading: boolean;
  isSpeaking: boolean;
  handsFreeActive: boolean;
  language?: string;
  onToggleHandsFree: () => void;
  onOpenImageGen: () => void;
  onSendMessage: (text: string) => void;
  onSpeakMessage: (text: string) => void;
  onStopSpeaking: () => void;
}

const SUGGESTIONS = [
  "Plan my day today",
  "Add a task: Review project",
  "Remember I prefer concise replies",
  "Tell me a quick motivational quote",
];

interface BubbleProps {
  item: Message;
  isSpeaking: boolean;
  lastUserText?: string;
  onSpeak: (text: string) => void;
  onStop: () => void;
  onRetry?: (text: string) => void;
}

const MessageBubble = memo<BubbleProps>(
  ({ item, isSpeaking, lastUserText, onSpeak, onStop, onRetry }) => {
    const isUser = item.role === "user";
    const isError = !isUser && item.text.startsWith("Connection error:");

    return (
      <View style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowAssistant]}>
        <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAssistant]}>
          <Text style={[styles.senderTag, isUser ? styles.senderUser : styles.senderRiya]}>
            {isUser ? "YOU" : "RIYA"}
          </Text>
          {!isUser && item.intent && item.intent !== "CHAT" && (
            <Text style={styles.intentTag}>{item.intent.replace("_", " ")}</Text>
          )}
          <Text selectable style={styles.msgText}>
            {item.text}
          </Text>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.inlineImage} resizeMode="cover" />
          ) : null}
          <View style={styles.msgFooter}>
            <Text style={styles.timeText}>{item.timestamp}</Text>
            <View style={styles.footerActions}>
              {isError && lastUserText && onRetry ? (
                <TouchableOpacity
                  style={styles.retryPill}
                  accessibilityRole="button"
                  accessibilityLabel="Retry message"
                  onPress={() => onRetry(lastUserText)}
                >
                  <RotateCcw size={12} strokeWidth={1.8} color={AI_UI.primaryText} />
                  <Text style={styles.retryText}>Retry</Text>
                </TouchableOpacity>
              ) : null}
              {!isUser && (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isSpeaking ? "Stop speaking" : "Speak reply"}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  onPress={() => (isSpeaking ? onStop() : onSpeak(item.spokenText || item.text))}
                >
                  {isSpeaking ? (
                    <Square size={14} strokeWidth={1.8} color={AI_UI.danger} />
                  ) : (
                    <Volume2 size={14} strokeWidth={1.8} color={AI_UI.accentBlue} />
                  )}
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </View>
    );
  }
);

export const ChatView: React.FC<Props> = ({
  messages,
  isLoading,
  isSpeaking,
  handsFreeActive,
  language = "en-US",
  onToggleHandsFree,
  onOpenImageGen,
  onSendMessage,
  onSpeakMessage,
  onStopSpeaking,
}) => {
  const [input, setInput] = useState("");
  const [slowWait, setSlowWait] = useState(false);
  const inputBaseRef = useRef("");
  const listRef = useRef<FlatList<Message>>(null);

  useEffect(() => {
    if (!isLoading) {
      setSlowWait(false);
      return;
    }
    const t = setTimeout(() => setSlowWait(true), 5000);
    return () => clearTimeout(t);
  }, [isLoading]);
  const {
    isListening,
    transcript,
    interimTranscript,
    error: sttError,
    startListening,
    stopListening,
  } = useSpeechRecognition(language, handsFreeActive);

  useEffect(() => {
    if (interimTranscript) {
      setInput(mergeTranscript(inputBaseRef.current, interimTranscript));
    }
  }, [interimTranscript]);

  useEffect(() => {
    if (transcript) {
      const merged = mergeTranscript(inputBaseRef.current, transcript);
      inputBaseRef.current = merged;
      setInput(merged);
    }
  }, [transcript]);

  const handleToggleDictate = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      inputBaseRef.current = input;
      startListening();
    }
  }, [isListening, input, startListening, stopListening]);

  const handleSend = useCallback(() => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput("");
    onSendMessage(trimmed);
  }, [input, isLoading, onSendMessage]);

  const keyExtractor = useCallback((item: Message) => item.id, []);

  const lastUserText = [...messages].reverse().find((m) => m.role === "user")?.text;

  const renderItem = useCallback(
    ({ item }: { item: Message }) => (
      <MessageBubble
        item={item}
        isSpeaking={isSpeaking}
        lastUserText={lastUserText}
        onSpeak={onSpeakMessage}
        onStop={onStopSpeaking}
        onRetry={onSendMessage}
      />
    ),
    [isSpeaking, lastUserText, onSpeakMessage, onStopSpeaking, onSendMessage]
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={90}
    >
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <ArcReactorButton
              active={handsFreeActive}
              speaking={isSpeaking}
              label={handsFreeActive ? "Listening for 'Hey Riya'..." : "Tap to toggle Hands-Free"}
              onPress={onToggleHandsFree}
            />
            <Text style={styles.emptyTitle}>Hey! I'm Riya.</Text>
            <Text style={styles.emptySub}>
              Your personal AI assistant. Ask anything or tap a quick prompt below:
            </Text>
            <View style={styles.chipsWrap}>
              {SUGGESTIONS.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={styles.chip}
                  accessibilityRole="button"
                  onPress={() => onSendMessage(s)}
                >
                  <Text style={styles.chipText}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        }
      />

      {isLoading && (
        <View style={styles.typingRow}>
          <ActivityIndicator size="small" color={AI_UI.accentBlue} />
          <Text style={styles.typingText}>
            {slowWait ? "Waking up Riya server..." : "Riya is thinking..."}
          </Text>
        </View>
      )}

      {sttError && (
        <View style={styles.typingRow}>
          <Text style={[styles.typingText, { color: AI_UI.danger }]}>{sttError}</Text>
        </View>
      )}

      <View style={styles.inputBarOuter}>
        <BlurView intensity={60} tint="dark" style={styles.inputBar}>
          <TouchableOpacity
            style={[styles.micBtn, isListening && styles.micBtnActive]}
            accessibilityRole="button"
            accessibilityLabel={isListening ? "Stop voice dictation" : "Start voice dictation"}
            onPress={handleToggleDictate}
          >
            {isListening ? (
              <Mic size={18} strokeWidth={1.8} color={AI_UI.primaryText} />
            ) : (
              <MicOff size={18} strokeWidth={1.8} color={AI_UI.text} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.micBtn}
            accessibilityRole="button"
            accessibilityLabel="Generate image"
            onPress={onOpenImageGen}
          >
            <ImagePlus size={18} strokeWidth={1.8} color={AI_UI.text} />
          </TouchableOpacity>
          <TextInput
            style={styles.input}
            placeholder={isListening ? "Listening..." : "Ask Riya anything..."}
            placeholderTextColor={AI_UI.muted}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={2000}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || isLoading) && styles.sendBtnDisabled]}
            accessibilityRole="button"
            accessibilityLabel="Send message"
            onPress={handleSend}
            disabled={!input.trim() || isLoading}
          >
            <Send size={17} strokeWidth={1.8} color={AI_UI.primaryText} />
          </TouchableOpacity>
        </BlurView>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  listContent: { padding: 14, gap: 10, flexGrow: 1 },
  emptyBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 28,
    paddingHorizontal: 16,
  },
  emptyTitle: {
    color: AI_UI.text,
    fontSize: 22,
    fontFamily: AI_FONTS.bold,
    marginTop: 18,
    marginBottom: 6,
  },
  emptySub: {
    color: AI_UI.muted,
    fontSize: 13,
    fontFamily: AI_FONTS.regular,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 18,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
  chip: {
    backgroundColor: AI_UI.pillBg,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  chipText: { color: AI_UI.textSoft, fontSize: 12, fontFamily: AI_FONTS.medium },
  msgRow: { flexDirection: "row" },
  msgRowUser: { justifyContent: "flex-end" },
  msgRowAssistant: { justifyContent: "flex-start" },
  bubble: {
    maxWidth: "85%",
    borderRadius: 18,
    borderCurve: "continuous",
    padding: 13,
    borderWidth: 1,
  },
  bubbleUser: {
    backgroundColor: AI_UI.panelStrong,
    borderColor: AI_UI.border,
  },
  bubbleAssistant: {
    backgroundColor: AI_UI.cardBg,
    borderColor: AI_UI.cardBorder,
  },
  senderTag: {
    fontSize: 10,
    fontFamily: AI_FONTS.bold,
    letterSpacing: 0.8,
    marginBottom: 3,
  },
  senderUser: { color: AI_UI.text },
  senderRiya: { color: AI_UI.accentBlue },
  intentTag: {
    color: AI_UI.accentPink,
    fontSize: 10,
    fontFamily: AI_FONTS.semi,
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  msgText: {
    color: AI_UI.textSoft,
    fontSize: 15,
    fontFamily: AI_FONTS.regular,
    lineHeight: 21,
  },
  inlineImage: {
    width: 220,
    height: 165,
    borderRadius: 14,
    marginTop: 8,
    backgroundColor: AI_UI.panel,
  },
  msgFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
    gap: 12,
  },
  footerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  retryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: AI_UI.primaryBg,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  retryText: {
    color: AI_UI.primaryText,
    fontSize: 11,
    fontFamily: AI_FONTS.semi,
  },
  timeText: { color: AI_UI.muted, fontSize: 10, fontFamily: AI_FONTS.regular },
  typingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  typingText: { color: AI_UI.mutedGlass, fontSize: 12, fontFamily: AI_FONTS.medium },
  inputBarOuter: {
    paddingHorizontal: 14,
    paddingBottom: 96,
    paddingTop: 4,
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    padding: 6,
    borderRadius: 999,
    overflow: "hidden",
    backgroundColor: AI_UI.panel,
    borderWidth: 1,
    borderColor: AI_UI.border,
  },
  micBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: AI_UI.pillBg,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  micBtnActive: {
    backgroundColor: AI_UI.primaryBg,
    borderColor: AI_UI.primaryBg,
  },
  input: {
    flex: 1,
    color: AI_UI.text,
    fontFamily: AI_FONTS.regular,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 15,
    maxHeight: 100,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: AI_UI.primaryBg,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
});
