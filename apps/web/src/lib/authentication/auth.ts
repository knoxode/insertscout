import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { sendVerificationEmail } from "../email/verification-email";
import { db } from "@insertscout/db";
import { sendPasswordResetEmail } from "../email/reset-password-email";
import { createAuthMiddleware } from "better-auth/api";
import { checkOnboarding } from "@insertscout/db/operations/onboarding";

export function getAuth() {
  const socialProviders: {
    github?: { clientId: string; clientSecret: string };
    google?: { clientId: string; clientSecret: string };
  } = {};

  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    socialProviders.github = {
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
    };
  }

  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    socialProviders.google = {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    };
  }

  return betterAuth({
    baseURL: process.env.BETTER_AUTH_URL,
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
        console.log("BETTER_AUTH_URL:", process.env.BETTER_AUTH_URL);

        console.log("Path:", ctx.path);
        console.log("User:", ctx.context?.user?.id);
        console.log("Error:", ctx.context?.returned);

        console.log("Incoming cookies:", ctx.headers?.get("cookie"));
        console.log("Sec-Fetch-Site:", ctx.headers?.get("sec-fetch-site"));
        console.log("Host:", ctx.headers?.get("host"));
        console.log("Host:", ctx.headers?.get("host"));
        console.log("X-Forwarded-Host:", ctx.headers?.get("x-forwarded-host"));
        console.log(
          "X-Forwarded-Proto:",
          ctx.headers?.get("x-forwarded-proto"),
        );
        console.log("X-Forwarded-For:", ctx.headers?.get("x-forwarded-for"));
        console.log("Origin:", ctx.headers?.get("origin"));
        console.log("Referer:", ctx.headers?.get("referer"));
        console.log("Sec-Fetch-Site:", ctx.headers?.get("sec-fetch-site"));

        if (ctx.path !== "/callback/:id") return;

        const session = ctx.context.newSession;
        if (!session?.user) return;

        const onboardCheck = await checkOnboarding(session.user.id);
        console.log("onboardCheck:", onboardCheck);
      }),
    },
    socialProviders,
    plugins: [nextCookies()],
  });
}
