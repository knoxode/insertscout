import { NextResponse } from "next/server";
import { serializeError } from "@insertscout/logger";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const [{ getAuth }, { markOnboardingCompleted }] = await Promise.all([
      import("@/lib/authentication/auth"),
      import("@insertscout/db/operations/onboarding"),
    ]);

    const auth = getAuth();

    const session = await auth.api.getSession({
      headers: req.headers,
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const updatedUser = await markOnboardingCompleted(session.user.id);

    if (!updatedUser) {
      return NextResponse.json(
        { error: "Failed to update onboarding state" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      user: updatedUser,
    });
  } catch (error) {
    logger.error({ err: serializeError(error) }, "Error completing onboarding");
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
