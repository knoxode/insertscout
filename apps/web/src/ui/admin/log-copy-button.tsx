"use client";

import { useState } from "react";
import { CheckIcon, ClipboardIcon } from "@heroicons/react/24/outline";

import { cn } from "@/lib/utils";

/** Small copy-to-clipboard control used by the log rows. */
export function CopyButton({
  value,
  label,
  className,
}: {
  value: string;
  label: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be denied; leave the button in its idle state.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-neutral-500/80 bg-neutral-800/90 text-neutral-200 shadow-md opacity-0 transition-all hover:border-neutral-300 hover:bg-neutral-700 hover:text-white focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white group-hover/row:opacity-100",
        copied && "border-emerald-500/80 bg-emerald-950/50 text-emerald-300 opacity-100",
        className,
      )}
    >
      {copied ? (
        <CheckIcon className="h-[18px] w-[18px]" />
      ) : (
        <ClipboardIcon className="h-[18px] w-[18px]" />
      )}
    </button>
  );
}
