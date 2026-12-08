"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Optional live tail. The page itself is a server component; refreshing keeps
 * the current filters because the URL is unchanged.
 */
export function LogAutoRefresh() {
  const router = useRouter();
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    const timer = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(timer);
  }, [enabled, router]);

  return (
    <button
      type="button"
      onClick={() => setEnabled((value) => !value)}
      aria-pressed={enabled}
      title={
        enabled ? "Pause the live tail" : "Refresh this view every 5 seconds"
      }
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium transition-colors ${
        enabled
          ? "border-emerald-700/70 bg-emerald-950/40 text-emerald-200"
          : "border-neutral-700/80 text-neutral-400 hover:border-neutral-500 hover:text-white"
      }`}
    >
      <span className="relative flex size-1.5">
        {enabled ? (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        ) : null}
        <span
          className={`relative inline-flex size-1.5 rounded-full ${
            enabled ? "bg-emerald-400" : "bg-neutral-500"
          }`}
        />
      </span>
      {enabled ? "Live" : "Paused"}
    </button>
  );
}
