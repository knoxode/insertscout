import { createLogger } from "@insertscout/logger";

export const logger = createLogger({ service: "web" });

export function getRequestId(headers: Headers): string {
  return headers.get("x-request-id") ?? crypto.randomUUID();
}

export function requestLogger(
  requestId: string,
  context: Record<string, unknown> = {},
) {
  return logger.child({ requestId, ...context });
}
