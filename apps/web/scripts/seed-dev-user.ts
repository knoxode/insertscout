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
