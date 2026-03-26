import { headers } from "next/headers";
import { redirect } from 'next/navigation';
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {

  const [{ getAuth }, { uploadSample }, { getCurrentUserCore }] = await Promise.all([
    import("@/lib/authentication/auth"),
    import("@insertscout/core/uploads/sampleUploads"),
    import("@insertscout/core/users/getCurrent")
  ]);

  const auth = getAuth();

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
