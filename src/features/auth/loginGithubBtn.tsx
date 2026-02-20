"use client";

import Image from "next/image";
import type { AuthMode } from "@/src/features/auth/AuthBox";
import { loginWithGithub } from "@/src/lib/authPage/formSubmission";

export default function ByGithubBtn({ mode }: { mode: AuthMode }) {
  const label =
    mode === "login"
      ? "Sign in with Github"
      : "Sign up with Github";

  return (
    <button className="
        w-full
        h-15
        bg-gray-950
        border border-neutral-700 
        rounded-lg
        hover:border-indigo-500
        hover:bg-gray-900
        transition

        flex items-center justify-center gap-3
      "
      onClick={() => (loginWithGithub())}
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


