import { auth } from "@/lib/authentication/auth";
import { headers } from "next/headers";
import { redirect } from 'next/navigation';
import { NextRequest, NextResponse } from "next/server";
import { uploadSample } from "@insertscout/core/uploads/sampleUploads";
import { getCurrentUserCore } from "@insertscout/core/users/getCurrent";

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/auth/login");
  };

  const user = await getCurrentUserCore(session!.user.id);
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
