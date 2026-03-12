import type { JobHandler } from "./types";

const handlers = new Map<string, JobHandler>();

export function registerHandler(name: string, handler: JobHandler) {
  if (handlers.has(name)) {
    console.warn(`Overwriting handler for job type "${name}"`);
  }
  handlers.set(name, handler);
}

export function getHandler(name: string): JobHandler | undefined {
  return handlers.get(name);
}

// explicit loader: import handler modules that call registerHandler()
// Keep explicit imports so you control startup ordering.
export async function loadHandlers() {
  await import("./bioAnalysisPipeline/handler");

  await import("./indexGenomeAnnotation/handler");
}
