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
    <label className="flex items-center gap-2 text-xs text-neutral-400">
      <input
        type="checkbox"
        checked={enabled}
        onChange={(event) => setEnabled(event.target.checked)}
        className="h-3.5 w-3.5 accent-chart-3"
      />
      Auto-refresh (5s)
    </label>
  );
}
