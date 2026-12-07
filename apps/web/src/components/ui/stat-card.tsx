import type { ReactNode } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCount } from "@insertscout/core/format/number";
import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: number | string;
  className?: string;
  children?: ReactNode;
};

/**
 * Compact metric tile used by the admin overview and any summary row.
 * Numeric values are grouped with the shared formatter.
 */
export function StatCard({ label, value, className, children }: StatCardProps) {
  return (
    <Card size="sm" className={className}>
      <CardHeader>
        <CardTitle className="text-xs uppercase tracking-widest text-neutral-500">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold">
          {typeof value === "number" ? formatCount(value) : value}
        </p>
        {children}
      </CardContent>
    </Card>
  );
}
