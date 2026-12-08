import { NextResponse } from "next/server";
import { serializeError } from "@insertscout/logger";
import { getRequestId, requestLogger } from "@/lib/logger";

type Body = {
  name?: unknown;
  emailPreference?: unknown;
};

export async function PATCH(req: Request) {
  const requestId = getRequestId(req.headers);

  const [{ getAuth }, { updateAccountSettings }] = await Promise.all([
    import("@/lib/authentication/auth"),
    import("@insertscout/db/operations/users"),
  ]);

  const auth = getAuth();
  const session = await auth.api.getSession({ headers: req.headers });

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const log = requestLogger(requestId, {
    route: "account.update",
    userId: session.user.id,
  });

  let body: Body;

  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const patch: { name?: string; emailPreference?: "in" | "out" } = {};

  if (body.name !== undefined) {
    if (typeof body.name !== "string") {
      return NextResponse.json(
        { error: "Name must be a string" },
        { status: 400 }
      );
    }

    const name = body.name.trim();

    if (name.length < 1 || name.length > 80) {
      return NextResponse.json(
        { error: "Name must be between 1 and 80 characters" },
        { status: 400 }
      );
    }

    patch.name = name;
  }

  if (body.emailPreference !== undefined) {
    if (body.emailPreference !== "in" && body.emailPreference !== "out") {
      return NextResponse.json(
        { error: "Email preference must be 'in' or 'out'" },
        { status: 400 }
      );
    }

    patch.emailPreference = body.emailPreference;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  try {
    const user = await updateAccountSettings(session.user.id, patch);

    if (!user) {
      return NextResponse.json({ error: "Update failed" }, { status: 500 });
    }

    log.info({ event: "account.update.success" }, "Account settings updated");

    return NextResponse.json({ user });
  } catch (error) {
    log.error(
      { event: "account.update.failure", err: serializeError(error) },
      "Account settings update failed"
    );

    return NextResponse.json(
      { error: "Failed to update account settings" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const requestId = getRequestId(req.headers);

  const [{ getAuth }, { deleteAccount }] = await Promise.all([
    import("@/lib/authentication/auth"),
    import("@insertscout/core/account/deleteAccount"),
  ]);

  const auth = getAuth();
  const session = await auth.api.getSession({ headers: req.headers });

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const log = requestLogger(requestId, {
    route: "account.delete",
    userId: session.user.id,
  });

  let password: unknown;

  try {
    const body = (await req.json()) as { password?: unknown };
    password = body.password;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (typeof password !== "string" || password.length === 0) {
    return NextResponse.json(
      { error: "Your password is required" },
      { status: 400 }
    );
  }

  try {
    await auth.api.signInEmail({
      body: {
        email: session.user.email,
        password,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Incorrect password" },
      { status: 403 }
    );
  }

  try {
    const result = await deleteAccount(session.user.id);

    log.info(
      {
        event: "account.delete.success",
        filesRemoved: result.filesRemoved,
        filesFailed: result.filesFailed,
      },
      "Account deleted"
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    log.error(
      { event: "account.delete.failure", err: serializeError(error) },
      "Account deletion failed"
    );

    return NextResponse.json(
      { error: "Failed to delete account" },
      { status: 500 }
    );
  }
}
