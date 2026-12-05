"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import EmailFormView from "@/ui/auth/EmailFormView";
import ByGoogleBtn from "@/ui/auth/loginGoogleBtn";
import ByGithubBtn from "@/ui/auth/loginGithubBtn";
import BrandHeader from "@/ui/brand/BrandHeader";
import type { AuthProviders } from "@/lib/authentication/providers";

export type AuthMode = "login" | "register";

function LeftHandBox({ mode }: { mode: AuthMode }) {
  const headingText = mode === "login" ? "Logged In" : "Signed Up";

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

function ForgotPasswordForm({ onBack }: { onBack: () => void }) {
  const [email, setEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setIsSending(true);

    const { authClient } = await import("@/lib/authentication/auth-client");

    try {
      await authClient.requestPasswordReset({
        email,
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });

      setSent(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsSending(false);
    }
  }

  if (sent) {
    return (
      <div className="space-y-4 text-center">
        <h3 className="text-xl font-semibold text-neutral-200">
          Check your email
        </h3>
        <p className="text-sm text-neutral-500">
          If an account exists for that email, we sent a password reset link.
        </p>

        <button
          type="button"
          onClick={onBack}
          className="text-sm underline text-neutral-300 hover:text-white"
        >
          Back to login
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-center space-y-2">
        <h3 className="text-xl font-semibold text-neutral-200">
          Reset your password
        </h3>
        <p className="text-sm text-neutral-500">
          Enter your email and we will send you a reset link.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="email"
          autoComplete="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl bg-neutral-900/70 border border-neutral-700 px-4 py-3 text-neutral-100 placeholder:text-neutral-500 outline-none focus:border-neutral-500"
          required
        />

        {error && <p className="text-sm text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={isSending}
          className="w-full rounded-xl bg-white text-black py-3 font-medium disabled:opacity-60"
        >
          {isSending ? "Sending..." : "Send reset email"}
        </button>

        <button
          type="button"
          onClick={onBack}
          className="w-full text-sm text-neutral-400 hover:text-neutral-200"
        >
          Back to login
        </button>
      </form>
    </div>
  );
}

function RightHandBox({
  mode,
  providers,
}: {
  mode: AuthMode;
  providers: AuthProviders;
}) {
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const hasSocialProvider = providers.google || providers.github;

  return (
    <>
      {hasSocialProvider && (
        <>
          <div className="flex flex-col space-y-3">
            {providers.google && <ByGoogleBtn mode={mode} />}
            {providers.github && <ByGithubBtn mode={mode} />}
          </div>

          <div className="my-6">
            <div className="h-px bg-neutral-800" />
          </div>
        </>
      )}

      {mode === "login" && showForgotPassword ? (
        <ForgotPasswordForm onBack={() => setShowForgotPassword(false)} />
      ) : (
        <EmailFormView
          mode={mode}
          {...(mode === "login"
            ? { onForgotPassword: () => setShowForgotPassword(true) }
            : {})}
        />
      )}
    </>
  );
}

export default function AuthBox({
  mode,
  providers,
}: {
  mode: AuthMode;
  providers: AuthProviders;
}) {
  const router = useRouter();

  async function handleAuthSuccess() {
    const { authClient } = await import("@/lib/authentication/auth-client");
    const sessionResult = await authClient.getSession();

    const onboardingCompleted =
      sessionResult.data?.user?.onboardingCompleted ?? false;

    if (!onboardingCompleted) {
      router.replace("/onboarding");
      return;
    }

    router.replace("/dashboard");
  }

  return (
    <div
      className="
        flex flex-row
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
      <div className="flex-1 flex flex-col items-center justify-center space-y-10 pr-8">
        <LeftHandBox mode={mode} />
      </div>

      <div className="hidden md:block w-px bg-neutral-700" />

      <div className="flex-1 flex flex-col pl-8 justify-center">
        <RightHandBox mode={mode} providers={providers} />
      </div>
    </div>
  );
}
