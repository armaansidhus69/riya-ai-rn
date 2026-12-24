/**
 * Pure auth-state logic: no Supabase import, no network, no DOM.
 *
 * Signup with email confirmation turned on has three possible meanings and only
 * one of them means "you are logged in". Getting that wrong is how an app shows
 * a signed-in shell to somebody who has not confirmed their address yet, then
 * fails every request afterwards. The classification lives here, away from the
 * client and the UI, so scripts/test-auth.ts can pin the rules down without a
 * live project.
 */

/** What a signup attempt actually accomplished. */
export type SignUpOutcome =
  /** Row created, no session. The confirmation link is in the user's inbox. */
  | { kind: "confirm_email"; email: string }
  /**
   * Supabase's anti-enumeration reply: for an address that already exists and is
   * confirmed it returns a user with an empty `identities` array and no session,
   * rather than admitting the address is taken.
   */
  | { kind: "already_registered"; email: string }
  /** A real session came back -- only possible when confirmation is disabled. */
  | { kind: "authenticated"; userId: string };

/** The subset of Supabase's signUp response this depends on. */
export interface SignUpResponseLike {
  user?: {
    id?: string;
    email?: string;
    identities?: unknown[] | null;
    email_confirmed_at?: string | null;
    confirmed_at?: string | null;
  } | null;
  session?: { access_token?: string } | null;
}

/**
 * Decides what a signup response means.
 *
 * Defaults to "check your email" for anything ambiguous. That is the safe
 * direction: telling a confirmed user to check their inbox is a small annoyance,
 * whereas claiming an unconfirmed user is authenticated breaks the whole session.
 */
export function classifySignUp(res: SignUpResponseLike, fallbackEmail = ""): SignUpOutcome {
  const user = res?.user || null;
  const session = res?.session || null;
  const email = user?.email || fallbackEmail;

  // A session is the only proof of authentication. Trust nothing else.
  if (session?.access_token && user?.id) {
    return { kind: "authenticated", userId: user.id };
  }

  // Empty identities on an otherwise-populated user is the "already taken" tell.
  // Distinguished from `undefined`, which just means the field was not returned.
  if (user && Array.isArray(user.identities) && user.identities.length === 0) {
    return { kind: "already_registered", email };
  }

  return { kind: "confirm_email", email };
}

/** Shape of the errors Supabase Auth returns. */
export interface AuthErrorLike {
  message?: string;
  code?: string;
  status?: number;
  name?: string;
}

/**
 * Turns a Supabase Auth error into something worth showing a person.
 *
 * Matches on `code` first and falls back to message text, because the codes were
 * added to gotrue partway through v2 and older deployments only send messages.
 * Anything unrecognised passes the original message through -- a slightly raw
 * message beats a generic one that hides what went wrong.
 */
export function authErrorMessage(err: AuthErrorLike | null | undefined): string {
  if (!err) return "";

  const code = String(err.code || "").toLowerCase();
  const raw = String(err.message || "");
  const msg = raw.toLowerCase();

  const is = (c: string, ...fragments: string[]) =>
    code === c || fragments.some((f) => msg.includes(f));

  if (is("email_not_confirmed", "email not confirmed", "not confirmed")) {
    return "This email isn't confirmed yet. Open the confirmation link we sent you, then log in.";
  }
  if (is("invalid_credentials", "invalid login credentials", "invalid email or password")) {
    return "That email and password don't match. Check both and try again.";
  }
  if (is("user_already_exists", "already registered", "already been registered")) {
    return "That email is already registered. Log in instead.";
  }
  if (is("weak_password", "password should be at least", "password is too short")) {
    return "Password is too short -- use at least 6 characters.";
  }
  if (is("validation_failed", "unable to validate email", "invalid email")) {
    return "That doesn't look like a valid email address.";
  }
  if (is("over_email_send_rate_limit", "for security purposes", "rate limit", "too many requests")) {
    return "Too many attempts. Wait a minute, then try again.";
  }
  if (is("signup_disabled", "signups not allowed", "signup is disabled")) {
    return "New signups are disabled for this project.";
  }
  if (is("email_address_not_authorized", "not authorized")) {
    return "This email address isn't allowed to sign up for this project.";
  }
  // Not an auth failure at all -- the request never landed. Say so, so the user
  // doesn't retype a password that was fine.
  if (msg.includes("failed to fetch") || msg.includes("networkerror") || msg.includes("network request failed")) {
    return "Can't reach the server. Check your connection and try again.";
  }

  return raw || "Something went wrong. Try again.";
}

/** Client-side form validation, so a doomed request is never sent. */
export function validateCredentials(
  email: string,
  password: string,
  mode: "login" | "signup"
): string {
  const trimmed = (email || "").trim();
  if (!trimmed) return "Enter your email address.";
  // Deliberately loose. Real validation is Supabase's job; this only catches
  // typos like a missing @ before spending a round trip on them.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return "That doesn't look like a valid email address.";
  }
  if (!password) return "Enter your password.";
  // Only enforced on signup: an existing account may predate any rule change,
  // and rejecting its password locally would lock the owner out of their data.
  if (mode === "signup" && password.length < 6) {
    return "Password must be at least 6 characters.";
  }
  return "";
}

/** localStorage key for the persisted Supabase session. */
export const AUTH_STORAGE_KEY = "rayi_auth";

/**
 * Marks the one-time claim of this device's pre-auth memories as done, per
 * account. Keyed by account id so two people sharing a device don't silently
 * inherit each other's claim state.
 */
export function migrationFlagKey(authUserId: string): string {
  return `rayi_device_claimed_${authUserId}`;
}
