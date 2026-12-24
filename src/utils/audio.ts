import * as Haptics from "expo-haptics";
import * as Speech from "expo-speech";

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

export class SpeechController {
  private static speechGeneration = 0;

  static cleanText(text: string): string {
    return text
      .replace(/```[\s\S]*?```/g, "")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/[*_~#>]/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }

  static stop() {
    this.speechGeneration++;
    try {
      Speech.stop();
    } catch {
      // ignore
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
    const cleanText = this.cleanText(text);
    if (!cleanText) return;

    const generation = ++this.speechGeneration;

    return new Promise((resolve) => {
      Speech.speak(cleanText, {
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
        onStopped: () => {
          resolve();
        },
        onError: () => {
          resolve();
        },
      });
    });
  }
}
