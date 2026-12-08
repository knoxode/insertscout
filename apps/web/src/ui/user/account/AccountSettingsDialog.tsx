"use client";

import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { XMarkIcon } from "@heroicons/react/24/outline";

/**
 * Overlay for the intercepted `/account-settings` route.
 *
 * Opening the route from inside the app renders the settings over the current
 * page; a direct visit still renders the full page. Radix supplies the focus
 * trap, Escape handling and scroll lock. Closing goes back in history so the
 * page underneath is preserved.
 */
export function AccountSettingsDialog({
  description,
  children,
}: {
  description: string;
  children: React.ReactNode;
}) {
  const router = useRouter();

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) router.back();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm" />

        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-[70] flex max-h-[90dvh] w-[min(56rem,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950/95 shadow-2xl focus:outline-none"
        >
          <div className="flex items-start justify-between gap-4 border-b border-neutral-800 px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <Dialog.Title className="text-xl font-semibold text-white">
                Account Settings
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-neutral-400">
                {description}
              </Dialog.Description>
            </div>

            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close account settings"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-neutral-400 transition-colors hover:bg-neutral-800/70 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </Dialog.Close>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
