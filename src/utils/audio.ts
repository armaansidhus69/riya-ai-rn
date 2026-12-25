import * as Haptics from "expo-haptics";
import * as Speech from "expo-speech";
import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import { getApiUrl } from "../config";
import { getAccessToken } from "./auth";
import { createRequestId, logger } from "./logger";
import { cleanTtsText, speakWithFallback } from "./ttsHelpers";

class SoundFX {
  playBoot(enabled: boolean = true) {
    if (!enabled) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }

  playClick(enabled: boolean = true) {
    if (!enabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }

  playListenStart(enabled: boolean = true, _pitch: "high" | "normal" | "low" = "normal") {
    if (!enabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }

  playListenStop(enabled: boolean = true) {
    if (!enabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }

  playSuccess(enabled: boolean = true) {
    if (!enabled) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }

  playError(enabled: boolean = true) {
    if (!enabled) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  }

  playMessage(enabled: boolean = true) {
    if (!enabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }

  playNotification(enabled: boolean = true) {
    if (!enabled) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  }

  playWake(enabled: boolean = true) {
    if (!enabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
  }
}

export const soundFX = new SoundFX();

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let result = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b1 = bytes[i];
    const b2 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b3 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    result += chars[b1 >> 2];
    result += chars[((b1 & 3) << 4) | (b2 >> 4)];
    result += i + 1 < bytes.length ? chars[((b2 & 15) << 2) | (b3 >> 6)] : "=";
    result += i + 2 < bytes.length ? chars[b3 & 63] : "=";
  }
  return result;
}

export class SpeechController {
  private static speechGeneration = 0;
  private static activePlayer: AudioPlayer | null = null;
  private static activeAbort: AbortController | null = null;

  static cleanText(text: string): string {
    return cleanTtsText(text);
  }

  static stop() {
    this.speechGeneration++;
    if (this.activeAbort) {
      try {
        this.activeAbort.abort();
      } catch {
        // ignore
      }
      this.activeAbort = null;
    }
    if (this.activePlayer) {
      try {
        this.activePlayer.pause();
        this.activePlayer.remove();
      } catch {
        // ignore
      }
      this.activePlayer = null;
    }
    try {
      Speech.stop();
    } catch {
      // ignore
    }
  }

  private static async playNeuralTTS(
    cleanText: string,
    generation: number,
    options: {
      voiceName?: string;
      volume?: number;
      mood?: string;
      personalityMode?: string;
      onEnd?: () => void;
    }
  ): Promise<boolean> {
    const requestId = createRequestId();
    const startedAt = Date.now();
    const controller = new AbortController();
    this.activeAbort = controller;
    const timer = setTimeout(() => controller.abort(), 12000);

    try {
      const token = await getAccessToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "X-Request-Id": requestId,
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(getApiUrl("/api/tts"), {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          text: cleanText,
          voice: options.voiceName || undefined,
          mood: options.mood || "neutral",
          personalityMode: options.personalityMode || "friendly",
        }),
      });

      if (!res.ok) {
        logger.warn("tts.neural_http_error", { status: res.status }, { requestId, durationMs: Date.now() - startedAt });
        return false;
      }

      const buf = await res.arrayBuffer();
      if (!buf || buf.byteLength === 0 || generation !== this.speechGeneration) {
        return false;
      }

      const base64 = arrayBufferToBase64(buf);
      const dataUri = `data:audio/mpeg;base64,${base64}`;

      return await new Promise<boolean>((resolve) => {
        if (generation !== this.speechGeneration) {
          resolve(false);
          return;
        }
        const player = createAudioPlayer({ uri: dataUri });
        this.activePlayer = player;
        player.volume = options.volume ?? 1.0;

        const sub = player.addListener("playbackStatusUpdate", (status) => {
          if (status.didJustFinish) {
            sub.remove();
            if (this.activePlayer === player) {
              this.activePlayer = null;
            }
            try {
              player.remove();
            } catch {
              // ignore
            }
            logger.info("tts.neural_played", { bytes: buf.byteLength }, { requestId, durationMs: Date.now() - startedAt });
            if (generation === this.speechGeneration) {
              options.onEnd?.();
            }
            resolve(true);
          }
        });

        player.play();
      });
    } catch (err) {
      logger.warn("tts.neural_fallback", undefined, { requestId, durationMs: Date.now() - startedAt, err });
      return false;
    } finally {
      clearTimeout(timer);
      if (this.activeAbort === controller) {
        this.activeAbort = null;
      }
    }
  }

  static async speak(
    text: string,
    options: {
      voiceName?: string;
      rate?: number;
      pitch?: number;
      volume?: number;
      lang?: string;
      onEnd?: () => void;
      mood?: string;
      personalityMode?: string;
    } = {}
  ): Promise<void> {
    this.stop();
    const generation = ++this.speechGeneration;

    await speakWithFallback(
      text,
      (clean) => this.playNeuralTTS(clean, generation, options),
      (clean) =>
        new Promise<void>((resolve) => {
          if (generation !== this.speechGeneration) {
            resolve();
            return;
          }
          Speech.speak(clean, {
            language: options.lang || "en-US",
            pitch: options.pitch ?? 1.05,
            rate: options.rate ?? 1.0,
            volume: options.volume ?? 1.0,
            voice: options.voiceName || undefined,
            onDone: () => {
              if (generation === this.speechGeneration) {
                options.onEnd?.();
              }
              resolve();
            },
            onStopped: () => resolve(),
            onError: () => resolve(),
          });
        })
    );
  }
}
