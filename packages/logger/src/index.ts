import pino, { type Logger, type LoggerOptions } from "pino";
import { getLogContext } from "./context";
import { resolveLogFile } from "./paths";

export type { Logger };
export type { LogContext } from "./context";
export { getLogContext, runWithLogContext } from "./context";
export { resolveLogFile } from "./paths";

const isProduction = process.env.NODE_ENV === "production";
const level = process.env.LOG_LEVEL ?? (isProduction ? "info" : "debug");
const service = process.env.SERVICE_NAME;
const logFile = process.env.LOG_FILE
  ? resolveLogFile(process.env.LOG_FILE)
  : undefined;

/**
 * Values that must never reach the log sink. Pino redacts by path, so both
 * top-level fields and common nested fields are covered.
 */
export const redactPaths = [
  "req.headers.authorization",
  "req.headers.cookie",
  "req.headers['x-api-key']",
  "res.headers['set-cookie']",
  "password",
  "token",
  "secret",
  "apiKey",
  "accessToken",
  "refreshToken",
  "email",
  "userEmail",
  "*.password",
  "*.token",
  "*.secret",
  "*.apiKey",
  "*.accessToken",
  "*.refreshToken",
  "*.email",
  "*.userEmail",
  "user.email",
  "session.token",
];

const prettyOptions = {
  colorize: true,
  translateTime: "SYS:standard",
  ignore: "pid,hostname",
};

const options: LoggerOptions = {
  level,
  ...(service ? { base: { service } } : {}),
  redact: {
    paths: redactPaths,
    censor: "[redacted]",
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    level(label) {
      return { level: label };
    },
  },
  // Ambient context (jobId, jobRunId, workerId, ...) added by the worker.
  mixin: () => getLogContext() ?? {},
};

if (logFile) {
  // Opt-in JSONL sink for local development. Both web and worker append to the
  // same file, which is what the /admin/logs page reads when LOKI_URL is unset.
  //
  // Pino does not allow a custom level formatter with multiple transport
  // targets, so the file gets numeric levels. The log viewer maps them back.
  delete options.formatters;
  options.transport = {
    targets: [
      isProduction
        ? { target: "pino/file", options: { destination: 1 } }
        : { target: "pino-pretty", options: prettyOptions },
      {
        target: "pino/file",
        options: { destination: logFile, mkdir: true },
      },
    ],
  };
} else if (!isProduction) {
  options.transport = {
    target: "pino-pretty",
    options: prettyOptions,
  };
}

export const logger: Logger = pino(options);

export function createLogger(context: Record<string, unknown>): Logger {
  return logger.child(context);
}

export function serializeError(err: unknown): Record<string, unknown> {
  if (err instanceof Error) {
    return {
      name: err.name,
      message: err.message,
      stack: err.stack,
    };
  }

  return { error: String(err) };
}
