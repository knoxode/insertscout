"use client";

import Image from "next/image";
import { authClient } from "@/src/lib/authentication/auth-client";
import type { AuthMode } from "@/src/features/auth/AuthBox";

export default function ByGithubBtn({ mode }: { mode: AuthMode }) {
  const label =
    mode === "login"
      ? "Sign in with Github"
      : "Sign up with Github";

  return (
    <button className="
        w-full px-4 py-2 
        h-15
        bg-gray-950
        border border-neutral-700 
        rounded-md
        hover:border-indigo-500
        hover:bg-indigo-500/5
        transition

        flex items-center justify-center gap-3
      "
      onClick={() =>
        authClient.signIn.social({ provider: "github" })
      }
    >
      <div className="relative w-10 h-10">
        <Image
          src="/GitHub_Invertocat_White.svg"
          alt="GitHub logo"
          fill
          className="object-contain"
        />
      </div>
      {label}
    </button>
  )
}


