"use client";

import { useState } from "react";
import { createPortal } from "react-dom";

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

  const close = () => {
    if (loading) return;
    setOpen(false);
    setError(null);
  };

  const handleConfirm = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await onConfirmAction();

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;

        throw new Error(
          body?.error ?? `Delete failed (${response.status}).`
        );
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
        className="text-sm px-3 py-1 rounded-md border border-red-700 text-red-400 hover:bg-red-900/20"
      >
        {triggerLabel}
      </button>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={close}
            />

            {/* Modal */}
            <div className="relative z-10 w-full max-w-3xl rounded-2xl bg-neutral-900 border border-neutral-800 shadow-xl p-8">
              <h2 className="text-3xl font-semibold text-red-400">
                {title}
              </h2>

              <div className="mt-2 text-xl text-neutral-400">
                {description}
              </div>

              {error && (
                <p
                  role="alert"
                  className="mt-4 rounded-md border border-red-800 bg-red-950/40 px-3 py-2 text-base text-red-300"
                >
                  {error}
                </p>
              )}

              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={close}
                  disabled={loading}
                  className="px-3 py-1.5 text-xl rounded-md bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  onClick={handleConfirm}
                  disabled={loading}
                  className="px-3 py-1.5 text-xl rounded-md bg-red-600 hover:bg-red-500 disabled:opacity-50"
                >
                  {loading ? "Deleting..." : confirmLabel}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
