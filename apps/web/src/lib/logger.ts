import { createLogger } from "@insertscout/logger";

export const logger = createLogger({ service: "web" });

export function requestLogger(
  requestId: string,
  context: Record<string, unknown> = {},
) {
  return logger.child({ requestId, ...context });
}
