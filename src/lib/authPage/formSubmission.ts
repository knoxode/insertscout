
import { authClient } from "@/src/lib/authentication/auth-client";
import type { AuthMode } from "@/src/features/auth/AuthBox";

export type formFields = {
  fullName: string,
  email: string,
  password: string,
}

async function loginWithEmail(email: string, password: string) {
  return authClient.signIn.email({ email, password });
}

async function registerWithEmail(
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

export async function sendToBetterAuth({ mode, form }: { mode: AuthMode; form: formFields }) {
  if (mode === "login") {
    return authClient.signIn.email({
      email: form.email,
      password: form.password,
    });
  }

  return authClient.signUp.email({
    name: form.fullName,
    email: form.email,
    password: form.password,
  });
}
