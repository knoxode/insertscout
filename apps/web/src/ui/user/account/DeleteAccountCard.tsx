"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";

const CONFIRM_WORD = "DELETE";

export function DeleteAccountCard({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const passwordId = useId();
  const confirmId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  const canSubmit = password.length > 0 && confirm === CONFIRM_WORD && !loading;

  useEffect(() => {
    if (!open) return;

    const panel = panelRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (event.key !== "Tab" || !panel) return;

      const focusable = panel.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input, [href], [tabindex]:not([tabindex="-1"])'
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (!first || !last) return;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open, loading]);

  const reset = () => {
    setPassword("");
    setConfirm("");
    setError(null);
  };

  const close = () => {
    if (loading) return;
    reset();
    setOpen(false);
  };

  const remove = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;

        throw new Error(body?.error ?? "Could not delete your account.");
      }

      window.location.assign("/");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete your account."
      );
      setLoading(false);
    }
  };

  return (
    <>
      <Panel variant="danger" className="p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-red-500/15 text-red-400">
            <ExclamationTriangleIcon className="size-4" />
          </span>

          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-neutral-100">
              Delete account
            </h2>
            <p className="mt-1 text-xs text-neutral-400">
              Permanently removes your account, projects, references and
              uploaded data. This cannot be undone.
            </p>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3 border-red-900/70 text-red-300 hover:border-red-700 hover:bg-red-950/40"
              onClick={() => setOpen(true)}
            >
              Delete account
            </Button>
          </div>
        </div>
      </Panel>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
            <div
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
              onClick={close}
            />

            <div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-account-title"
              className="relative z-10 w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900 p-5 shadow-2xl"
            >
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-red-400">
                  <ExclamationTriangleIcon className="size-5" />
                </span>

                <div className="min-w-0 flex-1">
                  <h2
                    id="delete-account-title"
                    className="text-base font-semibold text-neutral-100"
                  >
                    Delete {email}?
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-neutral-400">
                    This deletes every project, sample, reference and stored
                    file owned by this account. It cannot be undone.
                  </p>
                </div>
              </div>

              <form onSubmit={remove} className="mt-4 space-y-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor={passwordId}
                    className="text-xs font-medium text-neutral-400"
                  >
                    Confirm your password
                  </label>
                  <Input
                    id={passwordId}
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor={confirmId}
                    className="text-xs font-medium text-neutral-400"
                  >
                    Type <span className="font-mono text-neutral-200">{CONFIRM_WORD}</span> to confirm
                  </label>
                  <Input
                    id={confirmId}
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    autoComplete="off"
                    required
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-300"
                  >
                    {error}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={close}
                    disabled={loading}
                  >
                    Cancel
                  </Button>

                  <Button
                    type="submit"
                    size="sm"
                    disabled={!canSubmit}
                    className="bg-red-600 text-white hover:bg-red-500"
                  >
                    {loading ? "Deleting..." : "Delete account"}
                  </Button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
