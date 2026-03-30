import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { sendVerificationEmail } from "../email/verification-email";
import { db } from "@insertscout/db";
import { sendPasswordResetEmail } from "../email/reset-password-email";
import { createAuthMiddleware } from "better-auth/api";

export function getAuth() {
  return betterAuth({
    database: drizzleAdapter(db, {
      provider: "pg",
    }),
    user: {
      additionalFields: {
        role: {
          type: "string",
          input: false,
        },
        userEmailPreference: {
          type: "string",
          input: false,
        },
        onboardingCompleted: {
          type: "boolean",
          input: false,
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      sendResetPassword: async ({ user, url }) => {
        void sendPasswordResetEmail({
          to: user.email!,
          url,
          firstName: user.name.split(" ")[0]!,
        });
      },
      onPasswordReset: async ({ user }) => {
        console.log(`Password reset for ${user.email}`);
      },
    },

    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url, token }, request) => {
        void sendVerificationEmail({
          to: user.email!,
          url,
          firstName: user.name.split(" ")[0]!,
        });
      },
    },
    hooks: {
      after: createAuthMiddleware(async (ctx) => {
        console.log("=== BETTER AUTH HOOK ===");
        console.log("Path:", ctx.path);
        console.log("User:", ctx.context?.user?.id);
        console.log("Error:", ctx.context?.returned);

        console.log("Incoming cookies:", ctx.headers?.get("cookie"));
        console.log("Sec-Fetch-Site:", ctx.headers?.get("sec-fetch-site"));
        console.log("Host:", ctx.headers?.get("host"));
      }),
    },
    socialProviders: {
      github: {
        clientId: process.env.GITHUB_CLIENT_ID!,
        clientSecret: process.env.GITHUB_CLIENT_SECRET!,
      },
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      },
    },
    plugins: [nextCookies()],
  });
}
