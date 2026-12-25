import { Platform } from "react-native";
import { logger } from "./utils/logger";

const PROD_BACKEND_URL = "https://jarvis-lite-i7wn.onrender.com";

// Expo reads EXPO_PUBLIC_* env vars at bundle time.
const BACKEND_URL_OVERRIDE = (process.env.EXPO_PUBLIC_BACKEND_URL || "").trim();

export const API_BASE_URL = BACKEND_URL_OVERRIDE || PROD_BACKEND_URL;

logger.info("app.config_loaded", {
  platform: Platform.OS,
  apiBaseUrl: API_BASE_URL,
  hasOverride: Boolean(BACKEND_URL_OVERRIDE),
});

export const getApiUrl = (endpoint: string) => `${API_BASE_URL}${endpoint}`;
