import { NextRequest, NextResponse } from "next/server";
import { uploadSample } from "server/uploads/sample";
import { getCurrentUser } from "@/server-actions/auth/getCurrentUser";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  const userId = user.id;

  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const form = await req.formData();
  const projectId = form.get("projectId") as string | null;

  if (!projectId) {
    return NextResponse.json(
      { message: "Missing projectId" },
      { status: 400 }
    );
  }

  const files = form.getAll("files") as File[];

  await uploadSample(userId, projectId, files);

  return NextResponse.json({ success: true });
}
