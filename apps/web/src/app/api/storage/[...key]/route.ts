import type { NextRequest } from "next/server";
import { getRequestId, requestLogger } from "@/lib/logger";
import { reasonToStatus, streamStoredFile } from "@/lib/storage/serve";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
): Promise<Response> {
  const { key } = await params;

  const requestId = getRequestId(req.headers);
  const storedPath = key.join("/").replace(/^\/+/, "");
  const log = requestLogger(requestId, { route: "storage" });

  if (!key || key.length === 0) {
    log.warn({ reason: "missing_key" }, "Storage request missing key");
    return new Response("Bad request", { status: 400 });
  }

  const [{ getAuth }, { apiFileRetrieve }] = await Promise.all([
    import("@/lib/authentication/auth"),
    import("@insertscout/core/storage/webApi"),
  ]);

  const auth = getAuth();

  const session = await auth.api.getSession({
    headers: req.headers,
  });

  if (!session?.user) {
    log.warn(
      { reason: "no_session", path: storedPath },
      "Storage request without a session",
    );
    return new Response("Unauthorized", { status: 401 });
  }

  const result = await apiFileRetrieve(storedPath, key, session.user.id);

  if (!result.ok) {
    log.warn(
      {
        userId: session.user.id,
        path: storedPath,
        reason: result.reason,
        message: result.message,
      },
      "Storage request failed",
    );

    return new Response(result.message, {
      status: reasonToStatus(result.reason),
    });
  }

  return streamStoredFile(req, result.absolutePath, log);
}
