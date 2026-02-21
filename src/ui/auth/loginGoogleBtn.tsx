"use client";

import Image from "next/image";
import type { AuthMode } from "@/src/features/auth/AuthBox";
import { loginWithGoogle } from "@/src/lib/authPage/formSubmission";

export default function ByGoogleBtn({ mode }: { mode: AuthMode }) {
  const label =
    mode === "login"
      ? "Sign in with Google"
      : "Sign up with Google";

  return (
    <button className="
        w-full px-4 py-2 
        h-15
        border border-neutral-700
        bg-zinc-900
        rounded-md
        hover:border-indigo-500
        hover:bg-indigo-500/5
        transition
        flex items-center justify-center gap-3
      "
      onClick={() => (loginWithGoogle())}
    >
      <div className="relative w-10 h-10">
        <Image
          src="/web_light_rd_na.svg"
          alt="Google logo"
          fill
          className="object-contain"
        />
      </div>
      {label}
    </button>
  )
}

