"use client";

import { useId, useState } from "react";
import Image from "next/image";
import {
  BellIcon,
  CheckBadgeIcon,
  KeyIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { authClient } from "@/lib/authentication/auth-client";
import { DeleteAccountCard } from "./DeleteAccountCard";

type Props = {
  user: {
    name: string;
    email: string;
    emailVerified: boolean;
    emailPreference: "in" | "out";
    image: string | null;
    roles: string[];
  };
};

type Status = { tone: "ok" | "error"; message: string } | null;

function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean).slice(0, 2);

  return (
    parts
      .map((part) => part[0]?.toUpperCase())
      .filter(Boolean)
      .join("") || "?"
  );
}

function SectionCard({
  icon,
  title,
  description,
  className,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Panel className={className}>
      <div className="flex items-center gap-3 border-b border-neutral-800 px-5 py-4">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-400">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-neutral-100">{title}</h2>
          <p className="text-xs text-neutral-400">{description}</p>
        </div>
      </div>

      <div className="px-5 py-4">{children}</div>
    </Panel>
  );
}

function StatusLine({ status }: { status: Status }) {
  if (!status) return null;

  return (
    <p
      role="status"
      className={
        status.tone === "ok"
          ? "text-xs text-emerald-400"
          : "text-xs text-red-400"
      }
    >
      {status.message}
    </p>
  );
}

function Toggle({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-orange-500/50 focus-visible:outline-none disabled:opacity-50 " +
        (checked
          ? "border-orange-500/60 bg-orange-500/80"
          : "border-neutral-700 bg-neutral-800")
      }
    >
      <span
        className={
          "inline-block size-4 rounded-full bg-white shadow transition-transform " +
          (checked ? "translate-x-6" : "translate-x-1")
        }
      />
    </button>
  );
}

export function AccountSettings({ user }: Props) {
  const nameId = useId();
  const emailId = useId();
  const currentPasswordId = useId();
  const newPasswordId = useId();
  const confirmPasswordId = useId();

  const [name, setName] = useState(user.name);
  const [nameStatus, setNameStatus] = useState<Status>(null);
  const [savingName, setSavingName] = useState(false);

  const [emailPreference, setEmailPreference] = useState(user.emailPreference);
  const [emailStatus, setEmailStatus] = useState<Status>(null);
  const [savingEmail, setSavingEmail] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState<Status>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const isAdmin = user.roles.includes("admin");

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setNameStatus(null);
    setSavingName(true);

    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name }),
      });

      const body = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(body?.error ?? "Could not save your name.");
      }

      setNameStatus({ tone: "ok", message: "Name updated." });
    } catch (error) {
      setNameStatus({
        tone: "error",
        message:
          error instanceof Error ? error.message : "Could not save your name.",
      });
    } finally {
      setSavingName(false);
    }
  };

  const saveEmailPreference = async (next: "in" | "out") => {
    const previous = emailPreference;

    setEmailPreference(next);
    setEmailStatus(null);
    setSavingEmail(true);

    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ emailPreference: next }),
      });

      const body = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(body?.error ?? "Could not save this preference.");
      }

      setEmailStatus({
        tone: "ok",
        message:
          next === "in"
            ? "Completion emails are on."
            : "Completion emails are off.",
      });
    } catch (error) {
      setEmailPreference(previous);
      setEmailStatus({
        tone: "error",
        message:
          error instanceof Error
            ? error.message
            : "Could not save this preference.",
      });
    } finally {
      setSavingEmail(false);
    }
  };

  const savePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordStatus(null);

    if (newPassword.length < 8) {
      setPasswordStatus({
        tone: "error",
        message: "New password must be at least 8 characters.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordStatus({
        tone: "error",
        message: "New passwords do not match.",
      });
      return;
    }

    setSavingPassword(true);

    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });

      if (error) {
        throw new Error(error.message ?? "Could not change your password.");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordStatus({
        tone: "ok",
        message: "Password changed. Other sessions were signed out.",
      });
    } catch (error) {
      setPasswordStatus({
        tone: "error",
        message:
          error instanceof Error
            ? error.message
            : "Could not change your password.",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const emailNotificationsOn = emailPreference === "in";

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <SectionCard
          icon={<UserCircleIcon className="size-4" />}
          title="Profile"
          description="How you appear on projects and emails."
        >
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor={nameId}
                  className="text-xs font-medium text-neutral-400"
                >
                  Name
                </label>
                <Input
                  id={nameId}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  maxLength={80}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={emailId}
                  className="text-xs font-medium text-neutral-400"
                >
                  Email
                </label>
                <Input
                  id={emailId}
                  value={user.email}
                  readOnly
                  disabled
                  aria-describedby={`${emailId}-hint`}
                />
                <p id={`${emailId}-hint`} className="text-xs text-neutral-500">
                  {user.emailVerified
                    ? "Verified. Contact support to change your email."
                    : "Not verified — check your inbox for the link."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button
                type="submit"
                size="sm"
                disabled={savingName || name.trim() === user.name}
              >
                {savingName ? "Saving..." : "Save name"}
              </Button>
              <StatusLine status={nameStatus} />
            </div>
          </form>
        </SectionCard>

        <SectionCard
          icon={<KeyIcon className="size-4" />}
          title="Password"
          description="Changing it signs out your other sessions."
        >
          <form onSubmit={savePassword} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label
                  htmlFor={currentPasswordId}
                  className="text-xs font-medium text-neutral-400"
                >
                  Current password
                </label>
                <Input
                  id={currentPasswordId}
                  type="password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={newPasswordId}
                  className="text-xs font-medium text-neutral-400"
                >
                  New password
                </label>
                <Input
                  id={newPasswordId}
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={confirmPasswordId}
                  className="text-xs font-medium text-neutral-400"
                >
                  Confirm new password
                </label>
                <Input
                  id={confirmPasswordId}
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button type="submit" size="sm" disabled={savingPassword}>
                {savingPassword ? "Updating..." : "Update password"}
              </Button>
              <StatusLine status={passwordStatus} />
            </div>
          </form>
        </SectionCard>
      </div>

      <div className="space-y-4">
        <Panel className="p-5">
          <div className="flex items-center gap-4">
            {user.image ? (
              <Image
                src={user.image}
                alt=""
                width={56}
                height={56}
                unoptimized
                className="size-14 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-lg font-semibold text-neutral-300">
                {initials(user.name)}
              </div>
            )}

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-neutral-100">
                {user.name}
              </p>
              <p className="truncate text-xs text-neutral-500">{user.email}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full border border-neutral-700 px-2 py-0.5 text-xs text-neutral-300">
              {isAdmin ? "Admin" : "User"}
            </span>

            {user.emailVerified ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-300">
                <CheckBadgeIcon className="size-3.5" />
                Verified
              </span>
            ) : (
              <span className="rounded-full border border-yellow-500/30 bg-yellow-500/10 px-2 py-0.5 text-xs text-yellow-300">
                Unverified
              </span>
            )}
          </div>
        </Panel>

        <SectionCard
          icon={<BellIcon className="size-4" />}
          title="Notifications"
          description="Analysis completion emails."
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-neutral-200">
                  Email me when an analysis completes
                </p>
                <p className="text-xs text-neutral-500">
                  Sent once per finished project.
                </p>
              </div>

              <Toggle
                label="Email me when an analysis completes"
                checked={emailNotificationsOn}
                disabled={savingEmail}
                onChange={(next) =>
                  void saveEmailPreference(next ? "in" : "out")
                }
              />
            </div>

            <StatusLine status={emailStatus} />
          </div>
        </SectionCard>
      </div>
      </div>

      <DeleteAccountCard email={user.email} />
    </div>
  );
}
