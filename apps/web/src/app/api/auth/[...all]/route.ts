import { toNextJsHandler } from "better-auth/next-js";

let handlers: ReturnType<typeof toNextJsHandler>;

async function getHandlers() {
  if (!handlers) {
    const { getAuth } = await import("@/lib/authentication/auth");
    handlers = toNextJsHandler(getAuth());
  }
  return handlers;
}

export async function GET(req: Request) {
  return (await getHandlers()).GET(req);
}

export async function POST(req: Request) {
  return (await getHandlers()).POST(req);
}
