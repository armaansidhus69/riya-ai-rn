import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { logger } from "./utils/logger";

const PROD_BACKEND_URL = "https://jarvis-lite-i7wn.onrender.com";
const STORAGE_BACKEND_URL = "riya_custom_backend_url";
const STORAGE_GEMINI_KEY = "riya_custom_gemini_key";

const BACKEND_URL_OVERRIDE = (process.env.EXPO_PUBLIC_BACKEND_URL || "").trim();

export const API_BASE_URL = BACKEND_URL_OVERRIDE || PROD_BACKEND_URL;

let runtimeBackendUrl = "";
let runtimeGeminiApiKey = "";

export async function loadRuntimeConfig(): Promise<void> {
  try {
    const [savedUrl, savedKey] = await Promise.all([
      AsyncStorage.getItem(STORAGE_BACKEND_URL),
      AsyncStorage.getItem(STORAGE_GEMINI_KEY),
    ]);
    runtimeBackendUrl = (savedUrl || "").trim().replace(/\/+$/, "");
    runtimeGeminiApiKey = (savedKey || "").trim();
    logger.info("app.config_loaded", {
      platform: Platform.OS,
      hasCustomBackend: Boolean(runtimeBackendUrl),
      hasCustomApiKey: Boolean(runtimeGeminiApiKey),
    });
  } catch (err) {
    logger.warn("app.config_load_failed", undefined, { err });
  }
}

export function getEffectiveBackendUrl(): string {
  return runtimeBackendUrl || API_BASE_URL;
}

export function getCustomBackendUrl(): string {
  return runtimeBackendUrl;
}

export async function setCustomBackendUrl(url: string): Promise<void> {
  const clean = url.trim().replace(/\/+$/, "");
  runtimeBackendUrl = clean;
  if (clean) {
    await AsyncStorage.setItem(STORAGE_BACKEND_URL, clean);
  } else {
    await AsyncStorage.removeItem(STORAGE_BACKEND_URL);
  }
  logger.info("config.backend_url_updated", { hasCustomBackend: Boolean(clean) });
}

export function getCustomGeminiApiKey(): string {
  return runtimeGeminiApiKey;
}

export async function setCustomGeminiApiKey(key: string): Promise<void> {
  const clean = key.trim();
  runtimeGeminiApiKey = clean;
  if (clean) {
    await AsyncStorage.setItem(STORAGE_GEMINI_KEY, clean);
  } else {
    await AsyncStorage.removeItem(STORAGE_GEMINI_KEY);
  }
  logger.info("config.api_key_updated", { hasCustomApiKey: Boolean(clean) });
}

export const getApiUrl = (endpoint: string) => `${getEffectiveBackendUrl()}${endpoint}`;
