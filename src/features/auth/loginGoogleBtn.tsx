"use client";

import { authClient } from "@/src/lib/authentication/auth-client";
import type { AuthMode } from "@/src/features/auth/AuthBox";

export default function ByGoogleBtn({ mode }: { mode: AuthMode }) {
  const label =
    mode === "login"
      ? "Sign in with Google"
      : "Sign up with Google";

  return (
    <button className="
        w-full px-4 py-2 
        border border-neutral-700 
        rounded-md
        hover:border-indigo-500
        hover:bg-indigo-500/5
        transition
      "
      onClick={() =>
        authClient.signIn.social({ provider: "google" })
      }
    >
      {label}
    </button>
  )
}

