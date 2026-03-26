import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { projects } from "@insertscout/db/schema";

export async function POST(req: NextRequest) {
  try {
    const [{ getAuth }, { db }] = await Promise.all([
      import("@/lib/authentication/auth"),
      import("@insertscout/db"),
      import("@insertscout/db/schema")
    ]);
    const auth = getAuth();

    const session = await auth.api.getSession({ headers: req.headers });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const description = body.description == null ? null : String(body.description).trim();

    if (!name) return NextResponse.json({ error: "Project name is required" }, { status: 400 });
    if (name.length < 3) return NextResponse.json({ error: "Project name is too short" }, { status: 400 });
    if (name.length > 20) return NextResponse.json({ error: "Project name is too long" }, { status: 400 });

    const inserted = await db
      .insert(projects)
      .values({
        userId: session.user.id,
        name,
        description,
      })
      .returning({
        id: projects.id,
      });

    const newId = inserted?.[0]?.id;

    if (!newId) {
      return NextResponse.json({ error: "Failed to create project" }, { status: 500 });
    }

    return NextResponse.json({ id: String(newId) }, { status: 201 });
  } catch (err: any) {
    console.error("create project error:", err);
    return NextResponse.json({ error: err?.message ?? "Server error" }, { status: 500 });
  }
}

