import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createProjectCore } from "@insertscout/core/project/createProject";
import { serializeError } from "@insertscout/logger";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const [{ getAuth }] = await Promise.all([
      import("@/lib/authentication/auth"),
    ]);
    const auth = getAuth();

    const session = await auth.api.getSession({ headers: req.headers });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const description =
      body.description == null ? "" : String(body.description).trim();

    const result = await createProjectCore({
      inputName: name,
      inputDescription: description,
      userId: session.user.id,
    });

    if (!result.success) {
      return NextResponse.json({ errors: result.errors }, { status: 400 });
    }

    return NextResponse.json({ id: result.id }, { status: 201 });
  } catch (err: any) {
    logger.error({ err: serializeError(err) }, "Create project failed");
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 }
    );
  }
}
