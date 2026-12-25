import React, { useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Send, Volume2, Square, Mic, MicOff } from "lucide-react-native";
import type { Message } from "../types";
import { THEME } from "../theme";
import { ArcReactorButton } from "./ArcReactorButton";

interface Props {
  messages: Message[];
  isLoading: boolean;
  isSpeaking: boolean;
  handsFreeActive: boolean;
  onToggleHandsFree: () => void;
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

export const ChatView: React.FC<Props> = ({
  messages,
  isLoading,
  isSpeaking,
  handsFreeActive,
  onToggleHandsFree,
  onSendMessage,
  onSpeakMessage,
  onStopSpeaking,
}) => {
  const [input, setInput] = useState("");
  const listRef = useRef<FlatList<Message>>(null);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput("");
    onSendMessage(trimmed);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={90}
    >
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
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
                  onPress={() => onSendMessage(s)}
                >
                  <Text style={styles.chipText}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const isUser = item.role === "user";
          return (
            <View style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowAssistant]}>
              <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAssistant]}>
                <Text style={[styles.senderTag, isUser ? styles.senderUser : styles.senderRiya]}>
                  {isUser ? "YOU" : "RIYA"}
                </Text>
                {!isUser && item.intent && item.intent !== "CHAT" && (
                  <Text style={styles.intentTag}>{item.intent.replace("_", " ")}</Text>
                )}
                <Text style={[styles.msgText, isUser && styles.msgTextUser]}>{item.text}</Text>
                <View style={styles.msgFooter}>
                  <Text style={styles.timeText}>{item.timestamp}</Text>
                  {!isUser && (
                    <TouchableOpacity
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      onPress={() =>
                        isSpeaking ? onStopSpeaking() : onSpeakMessage(item.spokenText || item.text)
                      }
                    >
                      {isSpeaking ? (
                        <Square size={14} color={THEME.rose} />
                      ) : (
                        <Volume2 size={14} color={THEME.cyan} />
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          );
        }}
      />

      {isLoading && (
        <View style={styles.typingRow}>
          <ActivityIndicator size="small" color={THEME.cyan} />
          <Text style={styles.typingText}>Riya is thinking...</Text>
        </View>
      )}

      <View style={styles.inputBar}>
        <TouchableOpacity
          style={[styles.micBtn, handsFreeActive && styles.micBtnActive]}
          onPress={onToggleHandsFree}
        >
          {handsFreeActive ? (
            <Mic size={18} color="#030712" />
          ) : (
            <MicOff size={18} color={THEME.cyan} />
          )}
        </TouchableOpacity>
        <TextInput
          style={styles.input}
          placeholder="Ask Riya anything..."
          placeholderTextColor={THEME.textDim}
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={2000}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || isLoading) && { opacity: 0.45 }]}
          onPress={handleSend}
          disabled={!input.trim() || isLoading}
        >
          <Send size={18} color="#030712" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  listContent: { padding: 14, gap: 10, flexGrow: 1 },
  emptyBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  emptyTitle: { color: THEME.cyan, fontSize: 22, fontWeight: "800", marginTop: 18, marginBottom: 6 },
  emptySub: { color: THEME.textMuted, fontSize: 13, textAlign: "center", lineHeight: 19, marginBottom: 18 },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
  chip: {
    backgroundColor: THEME.surfaceAlt,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  chipText: { color: THEME.text, fontSize: 12, fontWeight: "600" },
  msgRow: { flexDirection: "row" },
  msgRowUser: { justifyContent: "flex-end" },
  msgRowAssistant: { justifyContent: "flex-start" },
  bubble: {
    maxWidth: "85%",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
  },
  bubbleUser: {
    backgroundColor: THEME.cyanSoft,
    borderColor: "rgba(6, 182, 212, 0.4)",
  },
  bubbleAssistant: {
    backgroundColor: THEME.surface,
    borderColor: THEME.border,
  },
  senderTag: { fontSize: 10, fontWeight: "800", letterSpacing: 0.8, marginBottom: 3 },
  senderUser: { color: THEME.cyan },
  senderRiya: { color: THEME.emerald },
  intentTag: {
    color: THEME.amber,
    fontSize: 10,
    fontWeight: "700",
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  msgText: { color: THEME.text, fontSize: 15, lineHeight: 21 },
  msgTextUser: { color: "#e0f2fe" },
  msgFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
    gap: 12,
  },
  timeText: { color: THEME.textDim, fontSize: 10 },
  typingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  typingText: { color: THEME.textMuted, fontSize: 12 },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    padding: 10,
    backgroundColor: THEME.surface,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  micBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: THEME.surfaceAlt,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: "center",
    justifyContent: "center",
  },
  micBtnActive: {
    backgroundColor: THEME.amber,
    borderColor: THEME.amber,
  },
  input: {
    flex: 1,
    backgroundColor: THEME.surfaceAlt,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 22,
    color: THEME.text,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    maxHeight: 110,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: THEME.cyan,
    alignItems: "center",
    justifyContent: "center",
  },
});
