import { getSupabase, isAuthConfigured } from "./supabaseClient";
import {
  authErrorMessage,
  classifySignUp,
  type SignUpOutcome,
} from "./authState";
import { createRequestId, logger } from "./logger";

export { isAuthConfigured };
export type { SignUpOutcome };

export interface AuthUser {
  id: string;
  email: string;
}

export type AuthResult<T> = { ok: true; data: T } | { ok: false; error: string };

export async function getCurrentUser(): Promise<AuthUser | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data?.session?.user) return null;
    return toAuthUser(data.session.user);
  } catch (err) {
    logger.warn("auth.get_current_user_failed", undefined, { err });
    return null;
  }
}

export async function getAccessToken(): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) return null;
    return data?.session?.access_token || null;
  } catch (err) {
    logger.warn("auth.get_access_token_failed", undefined, { err });
    return null;
  }
}

export function onAuthChange(cb: (user: AuthUser | null) => void): () => void {
  const supabase = getSupabase();
  if (!supabase) return () => {};

  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    cb(session?.user ? toAuthUser(session.user) : null);
  });

  return () => {
    try {
      data?.subscription?.unsubscribe();
    } catch {
      // Already torn down.
    }
  };
}

function toAuthUser(user: { id: string; email?: string | null }): AuthUser {
  return { id: user.id, email: user.email || "" };
}

export async function signUpWithEmail(
  email: string,
  password: string
): Promise<AuthResult<SignUpOutcome>> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: "Accounts aren't configured in this build." };

  const trimmed = email.trim();
  try {
    const { data, error } = await supabase.auth.signUp({
      email: trimmed,
      password,
    });
    if (error) {
      logger.warn("auth.signup_failed", { code: error.code });
      return { ok: false, error: authErrorMessage(error) };
    }
    const outcome = classifySignUp(data, trimmed);
    logger.info("auth.signup_outcome", { kind: outcome.kind });
    return { ok: true, data: outcome };
  } catch (err: any) {
    logger.error("auth.signup_exception", err);
    return { ok: false, error: authErrorMessage(err) };
  }
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthResult<AuthUser>> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: "Accounts aren't configured in this build." };

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      logger.warn("auth.signin_failed", { code: error.code });
      return { ok: false, error: authErrorMessage(error) };
    }
    if (!data?.session || !data?.user) {
      logger.warn("auth.signin_no_session");
      return { ok: false, error: "Login didn't return a session. Try again." };
    }
    logger.info("auth.signin_success", { userId: data.user.id });
    return { ok: true, data: toAuthUser(data.user) };
  } catch (err: any) {
    logger.error("auth.signin_exception", err);
    return { ok: false, error: authErrorMessage(err) };
  }
}

export async function resendConfirmation(email: string): Promise<AuthResult<true>> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: "Accounts aren't configured in this build." };

  try {
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
    });
    if (error) return { ok: false, error: authErrorMessage(error) };
    return { ok: true, data: true };
  } catch (err: any) {
    return { ok: false, error: authErrorMessage(err) };
  }
}

export async function signOut(): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  try {
    await supabase.auth.signOut({ scope: "local" });
    logger.info("auth.signout");
  } catch (err) {
    logger.warn("auth.signout_failed", undefined, { err });
  }
}

export class NotAuthenticatedError extends Error {
  constructor(message = "Not signed in") {
    super(message);
    this.name = "NotAuthenticatedError";
  }
}

const DEFAULT_TIMEOUT_MS = 45000;

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
  requestId = createRequestId()
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = Date.now();
  const method = (options.method || "GET").toUpperCase();
  const endpoint = url.replace(/^https?:\/\/[^/]+/, "");

  const headers = new Headers(options.headers || {});
  headers.set("X-Request-Id", requestId);

  try {
    const res = await fetch(url, { ...options, headers, signal: controller.signal });
    const durationMs = Date.now() - startedAt;
    if (res.ok) {
      logger.info("api.request_ok", { method, endpoint, status: res.status }, { requestId, durationMs });
    } else {
      logger.warn("api.request_http_error", { method, endpoint, status: res.status }, { requestId, durationMs });
    }
    return res;
  } catch (err: any) {
    const durationMs = Date.now() - startedAt;
    if (err?.name === "AbortError") {
      logger.error("api.request_timeout", err, { method, endpoint, timeoutMs }, { requestId, durationMs });
      throw new Error("Request timed out (server may be waking up). Please try again.");
    }
    logger.error("api.request_network_error", err, { method, endpoint }, { requestId, durationMs });
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function authedFetch(
  url: string,
  options: RequestInit = {},
  raw: boolean = false,
  requestId: string = createRequestId()
): Promise<any> {
  const token = await getAccessToken();
  if (!token) throw new NotAuthenticatedError();

  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `Bearer ${token}`);

  const response = await fetchWithTimeout(url, { ...options, headers }, DEFAULT_TIMEOUT_MS, requestId);
  if (!response.ok) {
    const errorBody = await response.text().catch(() => "No error body");
    throw new Error(`Server Error (${response.status}): ${errorBody || response.statusText}`);
  }
  if (raw) return response;
  return response.json();
}

export async function maybeAuthedFetch(
  url: string,
  options: RequestInit = {},
  requestId: string = createRequestId()
): Promise<any> {
  const token = await getAccessToken();

  const headers = new Headers(options.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetchWithTimeout(url, { ...options, headers }, DEFAULT_TIMEOUT_MS, requestId);
  if (!response.ok) {
    const errorBody = await response.text().catch(() => "No error body");
    throw new Error(`Server Error (${response.status}): ${errorBody || response.statusText}`);
  }
  return response.json();
}
