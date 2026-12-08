import { NextResponse } from "next/server";
import { serializeError } from "@insertscout/logger";
import { getRequestId, requestLogger } from "@/lib/logger";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = getRequestId(req.headers);
  const { id: annotationId } = await params;

  const [{ getAuth }, { deleteReference }] = await Promise.all([
    import("@/lib/authentication/auth"),
    import("@insertscout/core/reference/deleteReference"),
  ]);

  const auth = getAuth();
  const session = await auth.api.getSession({ headers: req.headers });

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const log = requestLogger(requestId, {
    route: "references.annotations.delete",
    referenceId: annotationId,
    userId: session.user.id,
  });

  const startTime = Date.now();

  try {
    const result = await deleteReference({
      kind: "annotation",
      id: annotationId,
      userId: session.user.id,
    });

    if (result.status === "not_found") {
      return NextResponse.json(
        { error: "Reference not found" },
        { status: 404 }
      );
    }

    if (result.status === "locked") {
      return NextResponse.json(
        { error: "This reference is locked and cannot be deleted." },
        { status: 409 }
      );
    }

    log.info(
      {
        event: "references.annotations.delete.success",
        mode: result.mode,
        filesRemoved: result.filesRemoved,
        durationMs: Date.now() - startTime,
      },
      "Reference annotation deleted"
    );

    return NextResponse.json({
      success: true,
      mode: result.mode,
      retainedForHistory: result.mode === "soft",
    });
  } catch (error) {
    log.error(
      {
        event: "references.annotations.delete.failure",
        durationMs: Date.now() - startTime,
        err: serializeError(error),
      },
      "Reference annotation delete failed"
    );

    return NextResponse.json(
      { error: "Failed to delete reference" },
      { status: 500 }
    );
  }
}
