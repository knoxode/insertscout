import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Shared table cells so reference and admin tables cannot drift in markup.
 */

export function NameVersionCell({
  name,
  version,
  className,
}: {
  name: ReactNode;
  version?: string | number | null;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col", className)}>
      <span className="font-medium text-white">{name}</span>
      {version != null && version !== "" ? (
        <span className="text-xs text-neutral-500">v{version}</span>
      ) : null}
    </div>
  );
}

export function MutedCell({ children }: { children: ReactNode }) {
  return <span className="text-sm text-neutral-400">{children}</span>;
}

export function MonoCell({ children }: { children: ReactNode }) {
  return (
    <span className="font-mono text-xs text-neutral-400">{children}</span>
  );
}
