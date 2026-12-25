import { NativeEventEmitter, NativeModules, PermissionsAndroid, Platform } from "react-native";
import { logger } from "./logger";

const { HandsFree } = NativeModules;

export interface WakeDetectedEvent {
  command: string;
  timestamp: number;
}

export interface ServiceStateEvent {
  state: string;
  message: string;
}

const emitter = HandsFree ? new NativeEventEmitter(HandsFree) : null;

export function isHandsFreeNativeAvailable(): boolean {
  return Platform.OS === "android" && Boolean(HandsFree);
}

async function ensureAudioPermission(): Promise<boolean> {
  if (Platform.OS !== "android") return true;
  const granted = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    {
      title: "Microphone Permission",
      message: "Riya AI needs microphone access for hands-free wake-word detection.",
      buttonPositive: "Allow",
      buttonNegative: "Deny",
    }
  );
  return granted === PermissionsAndroid.RESULTS.GRANTED;
}

export async function startHandsFree(): Promise<{ started: boolean; message: string }> {
  if (!isHandsFreeNativeAvailable()) {
    return {
      started: false,
      message: "HandsFree native module not compiled in this runtime (requires Android dev build).",
    };
  }
  try {
    const ok = await ensureAudioPermission();
    if (!ok) {
      logger.warn("permission.audio_denied", { feature: "handsfree" });
      return { started: false, message: "Microphone permission denied." };
    }
    const res = await HandsFree.start();
    logger.info("handsfree.start", { started: Boolean(res?.started) });
    return res;
  } catch (err: any) {
    logger.error("handsfree.start_failed", err);
    return { started: false, message: err?.message || "Failed to start" };
  }
}

export async function stopHandsFree(): Promise<{ stopped: boolean; message: string }> {
  if (!isHandsFreeNativeAvailable()) {
    return { stopped: false, message: "HandsFree native module not available" };
  }
  try {
    return await HandsFree.stop();
  } catch (err: any) {
    return { stopped: false, message: err?.message || "Failed to stop" };
  }
}

export async function pauseHandsFree(): Promise<{ paused: boolean }> {
  if (!isHandsFreeNativeAvailable() || !HandsFree.pause) return { paused: false };
  try {
    return await HandsFree.pause();
  } catch {
    return { paused: false };
  }
}

export async function resumeHandsFree(): Promise<{ resumed: boolean }> {
  if (!isHandsFreeNativeAvailable() || !HandsFree.resume) return { resumed: false };
  try {
    return await HandsFree.resume();
  } catch {
    return { resumed: false };
  }
}

export async function isHandsFreeRunning(): Promise<boolean> {
  if (!isHandsFreeNativeAvailable() || !HandsFree.isRunning) return false;
  try {
    const res = await HandsFree.isRunning();
    return Boolean(res?.running);
  } catch {
    return false;
  }
}

export function addHandsFreeListener(
  event: "wakeDetected" | "serviceStarted" | "serviceStopped" | "serviceError",
  handler: (data: any) => void
): () => void {
  if (!emitter) return () => {};
  const sub = emitter.addListener(event, handler);
  return () => sub.remove();
}
