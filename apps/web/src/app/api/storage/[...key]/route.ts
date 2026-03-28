import { NextRequest } from "next/server";
import fs from "node:fs";
import { Readable } from "node:stream";
import { stat } from "node:fs/promises";
export const dynamic = "force-dynamic";

function reasonToStatus(reason: string): number {
  switch (reason) {
    case "NOT_FOUND":
      return 404;
    case "UNAUTHORIZED":
      return 401;
    case "INVALID_NAMESPACE":
      return 400;
    case "INTERNAL_ERROR":
    default:
      return 500;
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
): Promise<Response> {
  const { key } = await params;

  const requestId = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
  const storedPath = key.join("/").replace(/^\/+/, "");

  if (!key || key.length === 0) {
    console.warn("[storage-api]", { requestId, reason: "missing_key" });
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
    console.warn("[storage-api]", {
      requestId,
      reason: "no_session",
      path: storedPath,
    });
    return new Response("Unauthorized", { status: 401 });
  }

  console.log(`API was called with: ${key}`)

  const result = await apiFileRetrieve(storedPath, key, session.user.id);

  if (!result.ok) {
    console.warn("[storage-api]", {
      requestId,
      userId: session.user.id,
      path: storedPath,
      reason: result.reason,
      message: result.message,
    });

    return new Response(result.message, {
      status: reasonToStatus(result.reason),
    });
  }

  const absolute = result.absolutePath;
  console.log("result.absolutePath =", result.absolutePath);
  console.log("result =", result);
  const fileStat = await stat(absolute);
  const fileSize = fileStat.size;

  const range = req.headers.get("range");

  if (!range) {
    const stream = fs.createReadStream(absolute);

    return new Response(Readable.toWeb(stream) as any, {
      status: 200,
      headers: {
        "Content-Length": fileSize.toString(),
        "Accept-Ranges": "bytes",
      },
    });
  }

  const match = range.match(/bytes=(\d*)-(\d*)/);
  if (!match) {
    console.warn("[storage-api]", { requestId, reason: "invalid_range", range });
    return new Response("Invalid Range", { status: 416 });
  }

  const start = match[1] ? parseInt(match[1], 10) : 0;
  const end = match[2] ? parseInt(match[2], 10) : fileSize - 1;

  if (start >= fileSize) {
    console.warn("[storage-api]", {
      requestId,
      reason: "range_not_satisfiable",
      start,
      fileSize,
    });

    return new Response("Range Not Satisfiable", {
      status: 416,
      headers: {
        "Content-Range": `bytes */${fileSize}`,
      },
    });
  }

  const safeEnd = Math.min(end, fileSize - 1);
  const chunkSize = safeEnd - start + 1;
  const stream = fs.createReadStream(absolute, { start, end: safeEnd });

  return new Response(Readable.toWeb(stream) as any, {
    status: 206,
    headers: {
      "Content-Range": `bytes ${start}-${safeEnd}/${fileSize}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize.toString(),
    },
  });
}
