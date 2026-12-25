import React, { useEffect, useState } from "react";
import { Animated, Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { PhoneOff, Mic, MicOff, Volume2 } from "lucide-react-native";
import { AI_FONTS, AI_UI, useEntranceAnimation } from "../theme";
import { ArcReactorButton } from "./ArcReactorButton";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import { logger } from "../utils/logger";

interface Props {
  visible: boolean;
  isThinking: boolean;
  isSpeaking: boolean;
  handsFreeActive: boolean;
  language?: string;
  lastReply?: string;
  onClose: () => void;
  onSendVoiceMessage: (text: string) => void;
  onStopSpeaking: () => void;
}

export const ActiveCallModal: React.FC<Props> = ({
  visible,
  isThinking,
  isSpeaking,
  handsFreeActive,
  language = "en-US",
  lastReply,
  onClose,
  onSendVoiceMessage,
  onStopSpeaking,
}) => {
  const entrance = useEntranceAnimation(visible);
  const [muted, setMuted] = useState(false);
  const {
    isListening,
    transcript,
    interimTranscript,
    error,
    startListening,
    stopListening,
  } = useSpeechRecognition(language, handsFreeActive);

  // Start listening when call opens or after Riya finishes thinking & speaking
  useEffect(() => {
    if (!visible || muted || isThinking || isSpeaking || isListening) return;
    const t = setTimeout(() => {
      startListening();
    }, 350);
    return () => clearTimeout(t);
  }, [visible, muted, isThinking, isSpeaking, isListening, startListening]);

  // Forward final recognized speech to chat
  useEffect(() => {
    if (!visible || !transcript.trim()) return;
    logger.info("call.voice_turn_submitted", { length: transcript.trim().length });
    onSendVoiceMessage(transcript.trim());
  }, [visible, transcript, onSendVoiceMessage]);

  const handleEndCall = () => {
    logger.info("call.ended");
    stopListening();
    onStopSpeaking();
    onClose();
  };

  const handleToggleMute = () => {
    if (muted) {
      setMuted(false);
    } else {
      setMuted(true);
      stopListening();
    }
  };

  const statusText = muted
    ? "Microphone muted"
    : isThinking
    ? "Riya is thinking..."
    : isSpeaking
    ? "Riya is speaking..."
    : isListening
    ? "Listening..."
    : "Connecting...";

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={handleEndCall}>
      <View style={styles.overlay}>
        <Animated.View style={[styles.container, entrance]}>
          <View style={styles.topInfo}>
            <Text style={styles.badge}>LIVE VOICE CALL</Text>
            <Text style={styles.title}>Riya AI</Text>
            <Text style={styles.status}>{statusText}</Text>
          </View>

          <View style={styles.centerOrb}>
            <ArcReactorButton
              active={isListening && !muted}
              speaking={isSpeaking}
              size={130}
              onPress={() => {
                if (isSpeaking) {
                  onStopSpeaking();
                } else if (isListening) {
                  stopListening();
                } else if (!muted) {
                  startListening();
                }
              }}
            />
          </View>

          <View style={styles.captionCard}>
            {interimTranscript ? (
              <Text style={styles.interimText} numberOfLines={3}>
                {interimTranscript}
              </Text>
            ) : lastReply ? (
              <Text style={styles.replyText} numberOfLines={4}>
                {lastReply}
              </Text>
            ) : (
              <Text style={styles.placeholderText}>Speak naturally — Riya is listening.</Text>
            )}
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
          </View>

          <View style={styles.controlsRow}>
            <TouchableOpacity
              style={[styles.ctrlBtn, muted && styles.ctrlBtnActive]}
              accessibilityRole="button"
              accessibilityLabel={muted ? "Unmute microphone" : "Mute microphone"}
              onPress={handleToggleMute}
            >
              {muted ? (
                <MicOff size={22} strokeWidth={1.8} color={AI_UI.primaryText} />
              ) : (
                <Mic size={22} strokeWidth={1.8} color={AI_UI.text} />
              )}
              <Text style={[styles.ctrlLabel, muted && { color: AI_UI.primaryText }]}>
                {muted ? "Unmute" : "Mute"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.ctrlBtn}
              accessibilityRole="button"
              accessibilityLabel="Interrupt Riya speech"
              onPress={onStopSpeaking}
            >
              <Volume2 size={22} strokeWidth={1.8} color={AI_UI.text} />
              <Text style={styles.ctrlLabel}>Interrupt</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.endBtn}
              accessibilityRole="button"
              accessibilityLabel="End voice call"
              onPress={handleEndCall}
            >
              <PhoneOff size={22} strokeWidth={1.8} color="#FFFFFF" />
              <Text style={styles.endLabel}>End</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: AI_UI.bg,
  },
  container: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 64,
    paddingBottom: 44,
  },
  topInfo: {
    alignItems: "center",
    gap: 6,
  },
  badge: {
    color: AI_UI.accentBlue,
    fontSize: 11,
    fontFamily: AI_FONTS.semi,
    letterSpacing: 1.4,
  },
  title: {
    color: AI_UI.text,
    fontSize: 28,
    fontFamily: AI_FONTS.bold,
  },
  status: {
    color: AI_UI.mutedGlass,
    fontSize: 14,
    fontFamily: AI_FONTS.medium,
  },
  centerOrb: {
    alignItems: "center",
    justifyContent: "center",
  },
  captionCard: {
    backgroundColor: AI_UI.cardBg,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
    borderRadius: 18,
    borderCurve: "continuous",
    padding: 16,
    minHeight: 90,
    justifyContent: "center",
  },
  interimText: {
    color: AI_UI.text,
    fontSize: 15,
    fontFamily: AI_FONTS.medium,
    textAlign: "center",
  },
  replyText: {
    color: AI_UI.textSoft,
    fontSize: 14,
    fontFamily: AI_FONTS.regular,
    textAlign: "center",
    lineHeight: 20,
  },
  placeholderText: {
    color: AI_UI.muted,
    fontSize: 13,
    fontFamily: AI_FONTS.regular,
    textAlign: "center",
  },
  errorText: {
    color: AI_UI.danger,
    fontSize: 12,
    fontFamily: AI_FONTS.regular,
    textAlign: "center",
    marginTop: 6,
  },
  controlsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    gap: 12,
  },
  ctrlBtn: {
    width: 82,
    height: 68,
    borderRadius: 20,
    backgroundColor: AI_UI.panel,
    borderWidth: 1,
    borderColor: AI_UI.border,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  ctrlBtnActive: {
    backgroundColor: AI_UI.primaryBg,
    borderColor: AI_UI.primaryBg,
  },
  ctrlLabel: {
    color: AI_UI.textSoft,
    fontSize: 11,
    fontFamily: AI_FONTS.medium,
  },
  endBtn: {
    width: 82,
    height: 68,
    borderRadius: 20,
    backgroundColor: AI_UI.danger,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  endLabel: {
    color: "#FFFFFF",
    fontSize: 11,
    fontFamily: AI_FONTS.semi,
  },
});
