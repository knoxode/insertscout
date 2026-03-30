"use client";

import { authClient } from "@/lib/authentication/auth-client";
import type { AuthMode } from "@/ui/auth/AuthBox";

const POST_SIGNIN_URL = "/auth/post-signin";

export type formFields = {
  name: string;
  email: string;
  password: string;
};

export async function loginWithGoogle() {
  return authClient.signIn.social({
    provider: "google",
    callbackURL: POST_SIGNIN_URL,
  });
}

export async function loginWithGithub() {
  return authClient.signIn.social({
    provider: "github",
    callbackURL: POST_SIGNIN_URL,
  });
}

export async function logout() {
  return authClient.signOut();
}

export async function sendToBetterAuth({
  mode,
  form,
}: {
  mode: AuthMode;
  form: formFields;
}) {
  const result =
    mode === "login"
      ? await authClient.signIn.email({
          email: form.email,
          password: form.password,
          callbackURL: POST_SIGNIN_URL,
        })
      : await authClient.signUp.email({
          name: form.name,
          email: form.email,
          password: form.password,
          callbackURL: POST_SIGNIN_URL,
        });

  if (result.error) {
    console.log(result.error.message, result.error.status, result.error.code);
  }

  return result;
}
