import type { ReactNode } from "react";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type PageHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  /** Optional right-hand summary rendered as label above value. */
  metaLabel?: string;
  metaValue?: ReactNode;
  metaClassName?: string;
  className?: string;
};

/**
 * Plain page header used by admin and other top-level screens.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  metaLabel,
  metaValue,
  metaClassName,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("space-y-2", className)}>
      {eyebrow ? (
        <p className="text-xs uppercase tracking-widest text-neutral-500">
          {eyebrow}
        </p>
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
          {description ? (
            <p className="max-w-3xl text-neutral-400">{description}</p>
          ) : null}
        </div>
        {metaValue !== undefined ? (
          <div className="space-y-1 text-right">
            {metaLabel ? (
              <p className="text-xs uppercase tracking-widest text-neutral-500">
                {metaLabel}
              </p>
            ) : null}
            <p className={cn("text-3xl font-semibold", metaClassName)}>
              {metaValue}
            </p>
          </div>
        ) : null}
      </div>
    </header>
  );
}

/**
 * Card variant used by reference-library and visualisation screens.
 */
export function PageHeaderCard({
  eyebrow,
  title,
  description,
  metaLabel,
  metaValue,
  metaClassName,
  className,
}: PageHeaderProps) {
  return (
    <Card
      className={cn(
        "overflow-hidden border-border/80 bg-card/60 backdrop-blur-[2px]",
        className,
      )}
    >
      <CardHeader className="flex flex-row items-start justify-between gap-6 border-border/60 px-6 py-5">
        <div className="space-y-2">
          {eyebrow ? (
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              {eyebrow}
            </p>
          ) : null}
          <CardTitle className="text-4xl font-semibold tracking-tight">
            {title}
          </CardTitle>
          {description ? (
            <CardDescription className="max-w-2xl text-lg">
              {description}
            </CardDescription>
          ) : null}
        </div>

        {metaValue !== undefined ? (
          <div className="space-y-3 text-right">
            {metaLabel ? (
              <p className="text-xs uppercase tracking-widest text-muted-foreground">
                {metaLabel}
              </p>
            ) : null}
            <p className={cn("text-3xl font-semibold", metaClassName)}>
              {metaValue}
            </p>
          </div>
        ) : null}
      </CardHeader>
    </Card>
  );
}
