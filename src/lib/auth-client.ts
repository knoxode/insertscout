"use client";

import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  // Optional: set your base URL if your API is under a sub-path or different domain
  baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:3000",
});

export async function loginWithEmail(email: string, password: string) {
  return authClient.signIn.email({ email, password });
}

export async function registerWithEmail(
  name: string,
  email: string,
  password: string
) {
  return authClient.signUp.email({ name, email, password });
}

export async function loginWithGoogle() {
  return authClient.signIn.social({ provider: "google" });
}

export async function loginWithGithub() {
  return authClient.signIn.social({ provider: "github" });
}

export async function logout() {
  return authClient.signOut();
}
