import { hashPassword } from "better-auth/crypto";

import { upsertCredentialUserDB } from "@insertscout/db/operations/users";

const email = process.env.DEV_USER_EMAIL ?? "dev@insertscout.local";
const password = process.env.DEV_USER_PASSWORD ?? "dev-password";
const name = process.env.DEV_USER_NAME ?? "Dev User";
const role = process.env.DEV_USER_ROLE ?? "admin";

const passwordHash = await hashPassword(password);

const user = await upsertCredentialUserDB({
  email,
  name,
  passwordHash,
  emailVerified: true,
  onboardingCompleted: true,
  role,
});

console.log(`Seeded development user ${user.email}`);
console.log(`  Email:    ${email}`);
console.log(`  Password: ${password}`);
console.log(`  Role:     ${role}`);
