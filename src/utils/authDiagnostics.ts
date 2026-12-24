import { hasSupabaseAnonKey, hasSupabaseUrl, isAuthConfigured } from "./supabaseClient";
import { getCurrentUser } from "./auth";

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
  console.log(
    "[Rayi auth] " +
      `urlPresent=${d.supabaseUrlPresent} ` +
      `anonKeyPresent=${d.supabaseAnonKeyPresent} ` +
      `authConfigured=${d.authConfigured} ` +
      `sessionPresent=${d.sessionPresent}`
  );
  return d;
}
