import { NextResponse } from "next/server";
import { findProjectOwnedByUser } from "@insertscout/db/queries/primitives";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {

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

  const project = await findProjectOwnedByUser(projectId, session.user.id);

  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  console.log("PROJECT DELETE API HIT", projectId);
  const startTime = Date.now();

  console.log(JSON.stringify({
    level: "info",
    event: "project.delete.request",
    projectId,
    timestamp: new Date().toISOString(),
  }));

  try {
    await requestProjectDeletion(projectId);

    const durationMs = Date.now() - startTime;

    console.log(JSON.stringify({
      level: "info",
      event: "project.delete.success",
      projectId,
      durationMs,
      timestamp: new Date().toISOString(),
    }));

    return NextResponse.json({ success: true });
  } catch (error) {
    const durationMs = Date.now() - startTime;

    console.error(JSON.stringify({
      level: "error",
      event: "project.delete.failure",
      projectId,
      durationMs,
      error: serializeError(error),
      timestamp: new Date().toISOString(),
    }));

    return NextResponse.json(
      { error: "Failed to delete project" },
      { status: 500 }
    );
  }
}

function serializeError(err: unknown) {
  if (err instanceof Error) {
    return {
      message: err.message,
      stack: err.stack,
      name: err.name,
    };
  }
  return { value: String(err) };
}
