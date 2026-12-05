import { describe, expect, it } from "bun:test";
import pino from "pino";

import { redactPaths, serializeError } from "../../packages/logger/src";

function captureLogger() {
  const lines: string[] = [];
  const stream = {
    write(line: string) {
      lines.push(line);
    },
  };
  const logger = pino(
    {
      base: undefined,
      redact: { paths: redactPaths, censor: "[redacted]" },
    },
    stream,
  );
  return { logger, lines };
}

describe("logger redaction", () => {
  it("redacts secrets and PII", () => {
    const { logger, lines } = captureLogger();
    logger.info(
      {
        password: "hunter2",
        token: "abc123",
        user: { email: "person@example.com" },
        nested: { secret: "s3cr3t" },
        safe: "visible",
      },
      "redaction check",
    );

    const entry = JSON.parse(lines[0]!);
    expect(entry.password).toBe("[redacted]");
    expect(entry.token).toBe("[redacted]");
    expect(entry.user.email).toBe("[redacted]");
    expect(entry.nested.secret).toBe("[redacted]");
    expect(entry.safe).toBe("visible");
  });
});

describe("serializeError", () => {
  it("serializes Error objects", () => {
    const result = serializeError(new Error("boom"));
    expect(result.name).toBe("Error");
    expect(result.message).toBe("boom");
    expect(typeof result.stack).toBe("string");
  });

  it("serializes non-Error values", () => {
    expect(serializeError("boom")).toEqual({ error: "boom" });
  });
});
