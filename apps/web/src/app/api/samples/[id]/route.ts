import { NextResponse } from "next/server";
import { findSampleUploadOwnedByUser } from "@insertscout/db/queries/primitives";
import { serializeError } from "@insertscout/logger";
import { getRequestId, requestLogger } from "@/lib/logger";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = getRequestId(req.headers);

  const [{ getAuth }, { requestSampleDeletion }] = await Promise.all([
    import("@/lib/authentication/auth"),
    import("@insertscout/core/sample/requestDeletion"),
  ]);
  const auth = getAuth();

  const session = await auth.api.getSession({
    headers: req.headers,
  });

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: sampleId } = await params;

  const log = requestLogger(requestId, {
    route: "samples.delete",
    sampleId,
    userId: session.user.id,
  });

  const sample = await findSampleUploadOwnedByUser(
    sampleId,
    session.user.id
  );

  if (!sample) {
    return NextResponse.json({ error: "Sample not found" }, { status: 404 });
  }

  const startTime = Date.now();

  log.info({ event: "sample.delete.request" }, "Sample delete requested");

  try {
    await requestSampleDeletion(sampleId);

    log.info(
      {
        event: "sample.delete.success",
        durationMs: Date.now() - startTime,
      },
      "Sample delete completed",
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    log.error(
      {
        event: "sample.delete.failure",
        durationMs: Date.now() - startTime,
        err: serializeError(error),
      },
      "Sample delete failed",
    );

    return NextResponse.json(
      { error: "Failed to delete sample" },
      { status: 500 }
    );
  }
}
