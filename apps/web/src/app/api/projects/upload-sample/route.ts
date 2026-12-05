import { type NextRequest, NextResponse } from "next/server";
import { findProjectOwnedByUser } from "@insertscout/db/queries/primitives";
import { serializeError } from "@insertscout/logger";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  const [{ getAuth }, { uploadSample }] = await Promise.all([
    import("@/lib/authentication/auth"),
    import("@insertscout/core/uploads/sampleUploads"),
  ]);

  const auth = getAuth();
  const session = await auth.api.getSession({ headers: req.headers });

  if (!session?.user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const form = await req.formData();
  const projectId = form.get("projectId");

  if (typeof projectId !== "string" || !projectId) {
    return NextResponse.json(
      { message: "Missing projectId" },
      { status: 400 }
    );
  }

  const project = await findProjectOwnedByUser(projectId, userId);

  if (!project) {
    return NextResponse.json({ message: "Project not found" }, { status: 404 });
  }

  const files = form.getAll("files") as File[];

  if (!files.length) {
    return NextResponse.json({ message: "No files provided" }, { status: 400 });
  }

  try {
    await uploadSample(userId, projectId, files);
    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error({ err: serializeError(error) }, "Sample upload failed");
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Upload failed" },
      { status: 400 }
    );
  }
}
