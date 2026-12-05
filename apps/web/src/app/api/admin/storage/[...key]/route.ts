import type { NextRequest } from "next/server";
import { isAdmin } from "@/lib/authentication/roles";
import { getRequestId, requestLogger } from "@/lib/logger";
import { reasonToStatus, streamStoredFile } from "@/lib/storage/serve";

export const dynamic = "force-dynamic";

/**
 * Admin-only storage proxy.
 *
 * The caller must be an admin, and must name the owner of the stored path.
 * `apiFileRetrieve` still validates that the path belongs to that owner, so
 * this does not bypass ownership checks; it only lets an admin resolve a file
 * for a different owner.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ key: string[] }> },
): Promise<Response> {
  const { key } = await params;
  const requestId = getRequestId(req.headers);
  const storedPath = key.join("/").replace(/^\/+/, "");
  const log = requestLogger(requestId, { route: "admin.storage" });

  if (!key || key.length === 0) {
    return new Response("Bad request", { status: 400 });
  }

  const ownerId = req.nextUrl.searchParams.get("owner");

  if (!ownerId) {
    return new Response("Missing owner", { status: 400 });
  }

  const [{ getAuthedUser }, { apiFileRetrieve }] = await Promise.all([
    import("@/lib/authentication/get-authed-user"),
    import("@insertscout/core/storage/webApi"),
  ]);

  const user = await getAuthedUser();

  if (!user || !isAdmin(user)) {
    log.warn(
      { reason: "not_admin", path: storedPath },
      "Admin storage request denied",
    );
    return new Response("Unauthorized", { status: 401 });
  }

  const result = await apiFileRetrieve(storedPath, key, ownerId);

  if (!result.ok) {
    log.warn(
      {
        adminId: user.id,
        ownerId,
        path: storedPath,
        reason: result.reason,
        message: result.message,
      },
      "Admin storage request failed",
    );

    return new Response(result.message, {
      status: reasonToStatus(result.reason),
    });
  }

  log.info(
    { adminId: user.id, ownerId, path: storedPath },
    "Admin storage access",
  );

  return streamStoredFile(req, result.absolutePath, log);
}
