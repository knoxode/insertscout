"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

type Props = {
  triggerLabel?: string;

  title: string;
  description: React.ReactNode;

  confirmLabel?: string;

  onConfirmAction: () => Promise<Response>;
  onSuccessAction?: () => void;
};

export function ConfirmDeleteButton({
  triggerLabel = "Delete",
  title,
  description,
  confirmLabel = "Delete",
  onConfirmAction,
  onSuccessAction,
}: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const titleId = useId();
  const descriptionId = useId();

  const panelRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const loadingRef = useRef(false);

  loadingRef.current = loading;

  const close = () => {
    if (loadingRef.current) return;
    setOpen(false);
    setError(null);
  };

  useEffect(() => {
    if (!open) return;

    const panel = panelRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }

      if (event.key !== "Tab" || !panel) return;

      const focusable = panel.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );

      if (focusable.length === 0) return;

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
    cancelRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  const handleConfirm = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await onConfirmAction();

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;

        throw new Error(body?.error ?? `Delete failed (${response.status}).`);
      }

      setOpen(false);
      onSuccessAction?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        className="rounded-md border border-red-900/70 px-2.5 py-1 text-xs text-red-400 transition-colors hover:border-red-700 hover:bg-red-950/40 focus-visible:ring-2 focus-visible:ring-red-500/40 focus-visible:outline-none"
      >
        {triggerLabel}
      </button>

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
              aria-labelledby={titleId}
              aria-describedby={descriptionId}
              className="relative z-10 w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900 p-5 shadow-2xl"
            >
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-red-400">
                  <TriangleAlert className="size-5" aria-hidden="true" />
                </span>

                <div className="min-w-0 flex-1">
                  <h2
                    id={titleId}
                    className="text-base font-semibold text-neutral-100"
                  >
                    {title}
                  </h2>
                  <div
                    id={descriptionId}
                    className="mt-1 text-sm leading-relaxed text-neutral-400"
                  >
                    {description}
                  </div>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="mt-4 rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-300"
                >
                  {error}
                </p>
              )}

              <div className="mt-5 flex justify-end gap-2">
                <Button
                  ref={cancelRef}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={close}
                  disabled={loading}
                >
                  Cancel
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={handleConfirm}
                  disabled={loading}
                  className="bg-red-600 text-white hover:bg-red-500"
                >
                  {loading ? "Deleting..." : confirmLabel}
                </Button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
