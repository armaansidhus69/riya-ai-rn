import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AUTH_STORAGE_KEY } from "./authState";

const url = (process.env.EXPO_PUBLIC_SUPABASE_URL || "").trim();
const anonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "").trim();

export const hasSupabaseUrl: boolean = Boolean(url);
export const hasSupabaseAnonKey: boolean = Boolean(anonKey);
export const isAuthConfigured: boolean = hasSupabaseUrl && hasSupabaseAnonKey;

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isAuthConfigured) return null;
  if (client) return client;

  client = createClient(url, anonKey, {
    auth: {
      storage: AsyncStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      flowType: "implicit",
      storageKey: AUTH_STORAGE_KEY,
    },
  });

  return client;
}
