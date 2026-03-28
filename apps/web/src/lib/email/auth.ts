import { timingSafeEqual } from "node:crypto";

export default function isAuthorized(request: Request) {
  const expected = process.env.WORKER_WEBHOOK_TOKEN;
  if (!expected) return false;

  const auth = request.headers.get("authorization") ?? "";
  const [scheme, token] = auth.split(" ");

  if (scheme !== "Bearer" || !token) return false;

  const a = Buffer.from(token);
  const b = Buffer.from(expected);

  if (a.length !== b.length) return false;

  return timingSafeEqual(a, b);
}
