import { authClient } from "@/src/lib/auth-client";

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
