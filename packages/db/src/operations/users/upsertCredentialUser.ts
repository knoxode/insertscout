import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";

import { db } from "../../db";
import { account, user } from "../../schema";

type UpsertCredentialUserArgs = {
  email: string;
  name: string;
  passwordHash: string;
  emailVerified?: boolean;
  onboardingCompleted?: boolean;
  /** Legacy primary role kept for compatibility with the `role` column. */
  role?: string;
  /** Full additive role set. When provided, it replaces the stored roles. */
  roles?: string[];
};

export async function upsertCredentialUserDB({
  email,
  name,
  passwordHash,
  emailVerified = true,
  onboardingCompleted = true,
  role,
  roles,
}: UpsertCredentialUserArgs) {
  const requestedRoles = roles?.filter(Boolean);
  const primaryRole = role ?? requestedRoles?.[0];

  const existing = await db.query.user.findFirst({
    where: (u, { eq }) => eq(u.email, email),
  });

  if (existing) {
    const existingRoles = existing.roles ?? [];
    // An explicit roles array is authoritative for seeded/administrative
    // accounts. A single legacy role only fills the default `['user']` set.
    const shouldReplaceRoles = requestedRoles?.length
      ? true
      : Boolean(role) &&
        (existingRoles.length === 0 ||
          (existingRoles.length === 1 && existingRoles[0] === "user"));

    const nextRoles = requestedRoles?.length
      ? requestedRoles
      : role
        ? [role]
        : undefined;

    await db
      .update(user)
      .set({
        name,
        emailVerified,
        onboardingCompleted,
        ...(primaryRole ? { role: primaryRole } : {}),
        ...(shouldReplaceRoles && nextRoles ? { roles: nextRoles } : {}),
        updatedAt: new Date(),
      })
      .where(eq(user.id, existing.id));

    const existingCredential = await db.query.account.findFirst({
      where: (a, { and, eq }) =>
        and(eq(a.userId, existing.id), eq(a.providerId, "credential")),
    });

    if (existingCredential) {
      await db
        .update(account)
        .set({ password: passwordHash, updatedAt: new Date() })
        .where(eq(account.id, existingCredential.id));
    } else {
      await db.insert(account).values({
        id: randomUUID(),
        accountId: existing.id,
        providerId: "credential",
        userId: existing.id,
        password: passwordHash,
      });
    }

    return existing;
  }

  const userId = randomUUID();

  await db.transaction(async (tx) => {
    await tx.insert(user).values({
      id: userId,
      name,
      email,
      emailVerified,
      onboardingCompleted,
      ...(primaryRole
        ? { role: primaryRole, roles: requestedRoles?.length ? requestedRoles : [primaryRole] }
        : {}),
    });

    await tx.insert(account).values({
      id: randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: passwordHash,
    });
  });

  return { id: userId, email, name };
}
