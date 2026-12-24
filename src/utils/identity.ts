import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "rayi_user_id";
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let cached: string | null = null;

export async function peekDeviceUserId(): Promise<string | null> {
  if (cached) return cached;
  try {
    const existing = await AsyncStorage.getItem(STORAGE_KEY);
    if (existing && UUID_RE.test(existing)) {
      cached = existing;
      return existing;
    }
  } catch {
    // ignore
  }
  return null;
}
