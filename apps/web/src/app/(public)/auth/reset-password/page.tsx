"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { authClient } from "@/lib/authentication/auth-client";
import BrandHeader from "@/ui/brand/BrandHeader";

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!done) return;

    const timeout = setTimeout(() => {
      router.push("/auth/login");
    }, 3000);

    return () => clearTimeout(timeout);
  }, [done, router]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Reset token is missing or invalid.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const { error } = await authClient.resetPassword({
      token,
      newPassword,
    });

    if (error) {
      setError("Could not reset password. The link may be expired.");
      return;
    }

    setDone(true);
  }

  if (done) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-neutral-300 text-center">
          Your password has been reset.<br />
          Redirecting to login...
        </p>
      </div>
    );
  }

  return (

    <div className="relative flex min-h-screen items-center justify-center px-6 font-sans">
      <div
        className="
            w-full max-w-3xl
            rounded-3xl
            px-8 py-10 sm:px-12 sm:py-14
            bg-white/5
            backdrop-blur-2xl
            border border-white/15
            shadow-2xl shadow-black/50
          "
      >
        <div className="flex flex-col items-center space-y-6">
          <BrandHeader size="hero" />

          {/* Divider */}
          <div className="w-24 h-px bg-linear-to-r from-transparent via-neutral-500/60 to-transparent" />

          <p className="text-base text-neutral-400 text-center">
            Set a new password for your account
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-10 space-y-5">
          <div className="flex flex-col gap-4">
            <input
              type="password"
              placeholder="New password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="
          w-full h-12 px-4
          rounded-xl
          bg-neutral-900/70
          border border-neutral-700
          text-neutral-100 placeholder:text-neutral-500
          outline-none
          focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400
          transition
        "
            />

            <input
              type="password"
              placeholder="Confirm password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="
          w-full h-12 px-4
          rounded-xl
          bg-neutral-900/70
          border border-neutral-700
          text-neutral-100 placeholder:text-neutral-500
          outline-none
          focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400
          transition
        "
            />
          </div>

          {error && (
            <p className="text-sm text-red-400 text-center">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="
        w-full h-12
        rounded-xl
        bg-white text-black font-medium
        hover:bg-neutral-200
        transition
      "
          >
            Set new password
          </button>
        </form>
      </div>
    </div>
  );
}
