import { NextResponse } from "next/server";
import { findProjectOwnedByUser } from "@insertscout/db/queries/primitives";
import { serializeError } from "@insertscout/logger";
import { getRequestId, requestLogger } from "@/lib/logger";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = getRequestId(req.headers);

  const [{ getAuth }, { requestProjectDeletion }] = await Promise.all([
    import("@/lib/authentication/auth"),
    import("@insertscout/core/project/transitions"),
  ]);

  const auth = getAuth();

  const session = await auth.api.getSession({
    headers: req.headers,
  });

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: projectId } = await params;

  const log = requestLogger(requestId, {
    route: "projects.delete",
    projectId,
    userId: session.user.id,
  });

  const project = await findProjectOwnedByUser(projectId, session.user.id);

  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const startTime = Date.now();

  log.info({ event: "project.delete.request" }, "Project delete requested");

  try {
    await requestProjectDeletion(projectId);

    log.info(
      {
        event: "project.delete.success",
        durationMs: Date.now() - startTime,
      },
      "Project delete completed",
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    log.error(
      {
        event: "project.delete.failure",
        durationMs: Date.now() - startTime,
        err: serializeError(error),
      },
      "Project delete failed",
    );

    return NextResponse.json(
      { error: "Failed to delete project" },
      { status: 500 }
    );
  }
}
