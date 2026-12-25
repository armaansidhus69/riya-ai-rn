import { hasSupabaseAnonKey, hasSupabaseUrl, isAuthConfigured } from "./supabaseClient";
import { getCurrentUser } from "./auth";
import { logger } from "./logger";

export interface AuthDiagnostics {
  supabaseUrlPresent: boolean;
  supabaseAnonKeyPresent: boolean;
  authConfigured: boolean;
  sessionPresent: boolean;
}

export async function collectAuthDiagnostics(): Promise<AuthDiagnostics> {
  let sessionPresent = false;
  try {
    sessionPresent = (await getCurrentUser()) !== null;
  } catch {
    // ignore
  }

  return {
    supabaseUrlPresent: hasSupabaseUrl,
    supabaseAnonKeyPresent: hasSupabaseAnonKey,
    authConfigured: isAuthConfigured,
    sessionPresent,
  };
}

export async function logAuthDiagnostics(): Promise<AuthDiagnostics> {
  const d = await collectAuthDiagnostics();
  logger.info("auth.diagnostics", { ...d });
  return d;
}
