"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { loginWithEmail, registerWithEmail } from "@/src/lib/auth";
import EmailFormView from "@/src/features/auth/EmailFormView";
import ByGoogleBtn from "@/src/features/auth/loginGoogleBtn";
import ByGithubBtn from "@/src/features/auth/loginGithubBtn";
import Divider from "@/src/features/auth/simpleDivider";

export type AuthMode = "login" | "register";

function LeftHandBox({ mode }: { mode: AuthMode }) {
  const headingText =
    mode === "login"
      ? "Logged In"
      : "Signed Up";
  const alternateLink =
    mode === "login"
      ? {
        text: "Don't have an account?",
        href: "/auth/register",
        linkText: "sign up here.",
      }
      : {
        text: "Already have an account?",
        href: "/auth/login",
        linkText: "log in here.",
      }
  return (
    <div className="flex-1 flex flex-col justify-center text-center">
      <h2 className="text-2xl font-semibold mb-3 tracking-tight">
        Let&apos;s Get You {headingText}
      </h2>

      <p className="text-sm text-neutral-500">
        {alternateLink.text}
      </p>

      <Link
        href={alternateLink.href}
        className="text-sm underline hover:text-primary"
      >
        {alternateLink.linkText}
      </Link>
    </div>
  );
}


function RightHandBox({ mode }: { mode: AuthMode }) {
  const router = useRouter();

  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleEmailSubmit(data: {
    name?: string;
    email: string;
    password: string;
  }) {
    setIsLoading(true);
    setError(null);

    try {
      if (mode === "login") {
        await loginWithEmail(data.email, data.password);
      } else {
        await registerWithEmail(
          data.name!,
          data.email,
          data.password
        );
      }

      router.push("/projects");
    } catch (err: any) {
      setError(err?.message ?? "Authentication failed");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex-1 flex flex-col justify-center gap-4">
      <ByGoogleBtn mode={mode} />
      <ByGithubBtn mode={mode} />
      <Divider mode="horizontal" />
      <EmailFormView
        mode={mode}
        onSubmit={handleEmailSubmit}
        error={error}
        isLoading={isLoading}
      />
    </div>
  );
}

export default function AuthBox({ mode }: { mode: AuthMode }) {
  return (
    <div className="
      w-[55vw] h-[55vh]
      min-h-[600px] min-w-[700px]
      rounded-3xl
      px-16 py-14
      bg-white/5
      backdrop-blur-xl
      border-2 border-white/20
      shadow-2xl shadow-black/40
    ">
      <div className="flex h-full justify-between gap-10">
        <LeftHandBox mode={mode} />
        <Divider mode="vertical" />
        <RightHandBox mode={mode} />
      </div>
    </div>
  );
}


