import pino, { type Logger, type LoggerOptions } from "pino";

export type { Logger };

export type LogContext = Record<string, unknown>;

const isProduction = process.env.NODE_ENV === "production";
const level = process.env.LOG_LEVEL ?? (isProduction ? "info" : "debug");
const service = process.env.SERVICE_NAME;

/**
 * Values that must never reach the log sink. Pino redacts by path, so both
 * top-level fields and common nested fields are covered.
 */
export const redactPaths = [
  "req.headers.authorization",
  "req.headers.cookie",
  "res.headers['set-cookie']",
  "password",
  "token",
  "secret",
  "apiKey",
  "accessToken",
  "refreshToken",
  "*.password",
  "*.token",
  "*.secret",
  "*.apiKey",
  "*.accessToken",
  "*.refreshToken",
  "*.email",
  "user.email",
  "session.token",
];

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
};

if (!isProduction) {
  options.transport = {
    target: "pino-pretty",
    options: {
      colorize: true,
      translateTime: "SYS:standard",
      ignore: "pid,hostname",
    },
  };
}

export const logger: Logger = pino(options);

export function createLogger(context: LogContext): Logger {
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
