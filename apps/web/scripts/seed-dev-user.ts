import { hashPassword } from "better-auth/crypto";

import { upsertCredentialUserDB } from "@insertscout/db/operations/users";

const email = process.env.DEV_USER_EMAIL ?? "dev@insertscout.local";
const password = process.env.DEV_USER_PASSWORD ?? "dev-password";
const name = process.env.DEV_USER_NAME ?? "Dev User";

// The developer account needs both roles:
// - admin: /admin dashboard, users, runs, logs
// - developer: onboarding review and other developer-facing controls
const roles = (process.env.DEV_USER_ROLES ?? "user,admin,developer")
  .split(",")
  .map((role) => role.trim())
  .filter(Boolean);

const role =
  process.env.DEV_USER_ROLE ??
  (roles.includes("admin") ? "admin" : (roles[0] ?? "user"));

const passwordHash = await hashPassword(password);

const user = await upsertCredentialUserDB({
  email,
  name,
  passwordHash,
  emailVerified: true,
  onboardingCompleted: true,
  role,
  roles,
});

console.log(`Seeded development user ${user.email}`);
console.log(`  Email:    ${email}`);
console.log(`  Password: ${password}`);
console.log(`  Role:     ${role}`);
console.log(`  Roles:    ${roles.join(", ")}`);

/*
 * A plain user account without admin/developer roles. Account settings, the
 * user dashboard and permission boundaries should be exercised as this user,
 * not as the privileged developer account.
 */
const plainEmail = process.env.DEV_USER2_EMAIL ?? "user@insertscout.local";
const plainPassword = process.env.DEV_USER2_PASSWORD ?? "dev-password";
const plainName = process.env.DEV_USER2_NAME ?? "Test User";

const plainPasswordHash = await hashPassword(plainPassword);

const plainUser = await upsertCredentialUserDB({
  email: plainEmail,
  name: plainName,
  passwordHash: plainPasswordHash,
  emailVerified: true,
  onboardingCompleted: true,
  role: "user",
  roles: ["user"],
});

console.log(`Seeded plain development user ${plainUser.email}`);
console.log(`  Email:    ${plainEmail}`);
console.log(`  Password: ${plainPassword}`);
console.log(`  Roles:    user`);
