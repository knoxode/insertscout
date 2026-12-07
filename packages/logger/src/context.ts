import { AsyncLocalStorage } from "node:async_hooks";

export type LogContext = Record<string, unknown>;

/**
 * Ambient log fields for the current async call chain. The worker wraps each
 * job handler so every pipeline log line inherits job/run identifiers without
 * threading a logger through every function.
 */
const storage = new AsyncLocalStorage<LogContext>();

export function runWithLogContext<T>(context: LogContext, fn: () => T): T {
  return storage.run(context, fn);
}

export function getLogContext(): LogContext | undefined {
  return storage.getStore();
}
