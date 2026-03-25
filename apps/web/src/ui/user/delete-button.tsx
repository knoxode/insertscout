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

  const handleConfirm = async () => {
    try {
      setLoading(true);

      await onConfirmAction();

      setOpen(false);
      onSuccessAction?.();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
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
              onClick={() => !loading && setOpen(false)}
            />

            {/* Modal */}
            <div className="relative z-10 w-full max-w-3xl rounded-2xl bg-neutral-900 border border-neutral-800 shadow-xl p-8">
              <h2 className="text-3xl font-semibold text-red-400">
                {title}
              </h2>

              <div className="mt-2 text-xl text-neutral-400">
                {description}
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setOpen(false)}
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
