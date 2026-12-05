import { NextResponse } from "next/server";
import { findSampleUploadOwnedByUser } from "@insertscout/db/queries/primitives";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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

  const sample = await findSampleUploadOwnedByUser(
    sampleId,
    session.user.id
  );

  if (!sample) {
    return NextResponse.json({ error: "Sample not found" }, { status: 404 });
  }

  console.log("SAMPLE DELETE API HIT", sampleId);
  const startTime = Date.now();

  console.log(JSON.stringify({
    level: "info",
    event: "sample.delete.request",
    sampleId,
    timestamp: new Date().toISOString(),
  }));

  try {
    await requestSampleDeletion(sampleId);

    const durationMs = Date.now() - startTime;

    console.log(JSON.stringify({
      level: "info",
      event: "sample.delete.success",
      sampleId,
      durationMs,
      timestamp: new Date().toISOString(),
    }));

    return NextResponse.json({ success: true });
  } catch (error) {
    const durationMs = Date.now() - startTime;

    console.error(JSON.stringify({
      level: "error",
      event: "sample.delete.failure",
      sampleId,
      durationMs,
      error: serializeError(error),
      timestamp: new Date().toISOString(),
    }));

    return NextResponse.json(
      { error: "Failed to delete sample" },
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
