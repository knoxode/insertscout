"use client";

import { authClient } from "@/src/lib/auth-client";
import type { AuthMode } from "@/src/features/auth/AuthBox";

export default function ByGithubBtn({ mode }: { mode: AuthMode }) {
  const label =
    mode === "login"
      ? "Sign in with Github"
      : "Sign up with Github";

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
        authClient.signIn.social({ provider: "github" })
      }
    >
      {label}
    </button>
  )
}


