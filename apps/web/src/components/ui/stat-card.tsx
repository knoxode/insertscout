import type { ReactNode } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { eyebrowClass } from "@/components/ui/panel";
import { formatCount } from "@insertscout/core/format/number";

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
        <CardTitle className={eyebrowClass}>{label}</CardTitle>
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
