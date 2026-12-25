import { Platform } from "react-native";

export type LogLevel = "DEBUG" | "INFO" | "WARN" | "ERROR" | "FATAL";

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  service: string;
  env: "dev" | "release";
  version: string;
  platform: string;
  event: string;
  requestId?: string;
  durationMs?: number;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
  context?: Record<string, unknown>;
}

const MAX_BUFFER = 100;
const recentLogs: LogEntry[] = [];

const REDACT_KEYS = new Set([
  "password",
  "token",
  "access_token",
  "refresh_token",
  "authorization",
  "apikey",
  "api_key",
  "secret",
  "pin",
  "pincode",
  "transcript",
  "command",
]);

function sanitize(ctx?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!ctx) return undefined;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(ctx)) {
    if (REDACT_KEYS.has(k.toLowerCase())) {
      out[k] = "[REDACTED]";
    } else {
      out[k] = v;
    }
  }
  return out;
}

function emit(
  level: LogLevel,
  event: string,
  opts?: {
    requestId?: string;
    durationMs?: number;
    err?: unknown;
    context?: Record<string, unknown>;
  }
) {
  if (level === "DEBUG" && typeof __DEV__ !== "undefined" && !__DEV__) {
    return;
  }

  const errObj =
    opts?.err instanceof Error
      ? {
          name: opts.err.name,
          message: opts.err.message,
          stack: opts.err.stack?.split("\n").slice(0, 6).join("\n"),
        }
      : opts?.err
      ? { name: "Error", message: String(opts.err) }
      : undefined;

  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    service: "riya-ai-rn",
    env: typeof __DEV__ !== "undefined" && __DEV__ ? "dev" : "release",
    version: "2.0.0",
    platform: Platform.OS,
    event,
    ...(opts?.requestId ? { requestId: opts.requestId } : {}),
    ...(typeof opts?.durationMs === "number" ? { durationMs: Math.round(opts.durationMs) } : {}),
    ...(errObj ? { error: errObj } : {}),
    ...(opts?.context ? { context: sanitize(opts.context) } : {}),
  };

  recentLogs.push(entry);
  if (recentLogs.length > MAX_BUFFER) {
    recentLogs.shift();
  }

  const line = JSON.stringify(entry);
  if (level === "ERROR" || level === "FATAL") {
    console.error(line);
  } else if (level === "WARN") {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export function createRequestId(): string {
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getRecentLogs(): readonly LogEntry[] {
  return recentLogs;
}

export const logger = {
  debug: (event: string, context?: Record<string, unknown>) => emit("DEBUG", event, { context }),
  info: (
    event: string,
    context?: Record<string, unknown>,
    meta?: { requestId?: string; durationMs?: number }
  ) => emit("INFO", event, { context, ...meta }),
  warn: (
    event: string,
    context?: Record<string, unknown>,
    meta?: { requestId?: string; durationMs?: number; err?: unknown }
  ) => emit("WARN", event, { context, ...meta }),
  error: (
    event: string,
    err?: unknown,
    context?: Record<string, unknown>,
    meta?: { requestId?: string; durationMs?: number }
  ) => emit("ERROR", event, { err, context, ...meta }),
  fatal: (event: string, err?: unknown, context?: Record<string, unknown>) =>
    emit("FATAL", event, { err, context }),
};
