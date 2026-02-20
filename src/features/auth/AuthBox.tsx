"use client";

import Link from "next/link";
import EmailFormView from "@/src/features/auth/EmailFormView";
import ByGoogleBtn from "@/src/features/auth/loginGoogleBtn";
import ByGithubBtn from "@/src/features/auth/loginGithubBtn";
import BrandHeader from "@/src/ui/brand/BrandHeader";

export type AuthMode = "login" | "register";

function LeftHandBox({ mode }: { mode: AuthMode }) {
  const headingText =
    mode === "login" ? "Logged In" : "Signed Up";

  const alternateLink =
    mode === "login"
      ? {
        text: "Don't have an account? ",
        href: "/auth/register",
        linkText: "sign up here.",
      }
      : {
        text: "Already have an account? ",
        href: "/auth/login",
        linkText: "log in here.",
      };

  return (
    <>
      <BrandHeader size="hero" />

      <div className="w-32 h-px bg-neutral-700" />

      <div className="space-y-3 max-w-md text-center">
        <h2 className="text-2xl font-semibold tracking-tight text-neutral-200">
          Let&apos;s Get You {headingText}
        </h2>

        <p className="text-sm text-neutral-500">
          {alternateLink.text}
          <Link
            href={alternateLink.href}
            className="underline hover:text-neutral-300 transition-colors"
          >
            {alternateLink.linkText}
          </Link>
        </p>
      </div>
    </>
  );
}

function RightHandBox({ mode }: { mode: AuthMode }) {
  return (
    <>
      {/* Social buttons block */}
      <div className="flex flex-col space-y-3">
        <ByGoogleBtn mode={mode} />
        <ByGithubBtn mode={mode} />
      </div>

      {/* Divider block */}
      <div className="my-6">
        <div className="h-px bg-neutral-800" />
      </div>

      {/* Form block */}
      <EmailFormView mode={mode} />
    </>
  );
}

export default function AuthBox({ mode }: { mode: AuthMode }) {
  return (
    <div
      className="
        flex
        flex-row
        w-[90vw] max-w-[1100px]
        min-h-[520px]
        rounded-3xl
        px-8 py-8
        bg-white/5
        backdrop-blur-2xl
        border border-white/15
        shadow-2xl shadow-black/50
      "
    >

      {/* LEFT COLUMN */}
      <div className="flex-1 flex flex-col items-center justify-center space-y-10 pr-8">
        <LeftHandBox mode={mode} />
      </div>

      {/* VERTICAL DIVIDER */}
      <div className="hidden md:block w-px bg-neutral-700" />

      {/* RIGHT COLUMN */}
      <div className="flex-1 flex flex-col pl-8 justify-center">
        <RightHandBox mode={mode} />
      </div>

    </div>
  );
}
