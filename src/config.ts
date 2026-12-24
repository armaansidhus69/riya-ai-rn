import { Platform } from 'react-native';

const PROD_BACKEND_URL = 'https://jarvis-lite-i7wn.onrender.com';

// Expo reads EXPO_PUBLIC_* env vars at bundle time.
const BACKEND_URL_OVERRIDE = (process.env.EXPO_PUBLIC_BACKEND_URL || '').trim();

export const API_BASE_URL = BACKEND_URL_OVERRIDE || PROD_BACKEND_URL;

console.log(`[Riya RN Config] Platform: ${Platform.OS}, API Base URL: ${API_BASE_URL}`);

export const getApiUrl = (endpoint: string) => `${API_BASE_URL}${endpoint}`;
