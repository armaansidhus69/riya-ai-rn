import { useCallback, useEffect, useRef, useState } from "react";
import { NativeEventEmitter, NativeModules, PermissionsAndroid, Platform } from "react-native";
import { pauseHandsFree, resumeHandsFree } from "../utils/handsFreeNative";
import { logger } from "../utils/logger";

const { RiyaSpeech } = NativeModules;
const emitter = RiyaSpeech ? new NativeEventEmitter(RiyaSpeech) : null;

export function isSpeechRecognitionAvailable(): boolean {
  return Platform.OS === "android" && Boolean(RiyaSpeech);
}

export function useSpeechRecognition(
  language: string = "en-US",
  handsFreeActive: boolean = false
) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const handsFreeRef = useRef(handsFreeActive);
  handsFreeRef.current = handsFreeActive;

  useEffect(() => {
    if (!emitter) return;
    const subPartial = emitter.addListener("speechPartial", (e: any) => {
      if (e?.text) setInterimTranscript(String(e.text));
    });
    const subResult = emitter.addListener("speechResult", (e: any) => {
      setIsListening(false);
      setInterimTranscript("");
      if (e?.text) setTranscript(String(e.text));
      if (handsFreeRef.current) {
        resumeHandsFree().catch((err) => logger.warn("handsfree.resume_failed", undefined, { err }));
      }
    });
    const subEnd = emitter.addListener("speechEnd", () => {
      setIsListening(false);
    });
    const subErr = emitter.addListener("speechError", (e: any) => {
      setIsListening(false);
      setInterimTranscript("");
      const msg = String(e?.message || "Speech recognition error");
      setError(msg);
      logger.warn("speech.stt_error", { code: e?.code, message: msg });
      if (handsFreeRef.current) {
        resumeHandsFree().catch((err) => logger.warn("handsfree.resume_failed", undefined, { err }));
      }
    });
    return () => {
      subPartial.remove();
      subResult.remove();
      subEnd.remove();
      subErr.remove();
    };
  }, []);

  const startListening = useCallback(async () => {
    setError(null);
    setTranscript("");
    setInterimTranscript("");

    if (!isSpeechRecognitionAvailable()) {
      setError("Speech dictation requires an Android build.");
      return;
    }

    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: "Microphone Permission",
          message: "Riya AI needs microphone access for voice dictation.",
          buttonPositive: "Allow",
          buttonNegative: "Deny",
        }
      );
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        logger.warn("permission.audio_denied", { feature: "stt_dictation" });
        setError("Microphone permission denied.");
        return;
      }

      if (handsFreeRef.current) {
        await pauseHandsFree().catch(() => {});
      }
      await RiyaSpeech.start(language);
      setIsListening(true);
      logger.info("speech.stt_started", { language });
    } catch (err: any) {
      setIsListening(false);
      setError(err?.message || "Failed to start speech recognition.");
      logger.error("speech.stt_start_failed", err);
    }
  }, [language]);

  const stopListening = useCallback(async () => {
    if (!isSpeechRecognitionAvailable()) return;
    try {
      await RiyaSpeech.stop();
      setIsListening(false);
    } catch (err) {
      logger.warn("speech.stt_stop_failed", undefined, { err });
    }
  }, []);

  return {
    isListening,
    transcript,
    interimTranscript,
    error,
    isAvailable: isSpeechRecognitionAvailable(),
    startListening,
    stopListening,
  };
}
