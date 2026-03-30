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
  const url = new URL(req.url);

  console.log("=== CALLBACK DEBUG ===");
  console.log("URL:", url.toString());
  console.log("Method:", req.method);
  console.log("State param:", url.searchParams.get("state"));
  console.log("Cookies:", req.headers.get("cookie"));
  console.log("Sec-Fetch-Site:", req.headers.get("sec-fetch-site"));
  return (await getHandlers()).GET(req);
}

export async function POST(req: Request) {
  return (await getHandlers()).POST(req);
}
