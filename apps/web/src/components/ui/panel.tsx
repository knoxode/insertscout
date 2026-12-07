import type * as React from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Shared surface primitives for the hand-rolled panels that used to repeat the
 * same neutral border/background recipes across screens.
 */
const PANEL_VARIANTS = {
  default: "rounded-xl border border-neutral-800 bg-neutral-900/40",
  muted: "rounded-xl border border-neutral-800 bg-neutral-900/70",
  warning: "rounded-xl border border-yellow-500/30 bg-yellow-500/10",
  danger: "rounded-xl border border-red-500/30 bg-red-500/10",
  success: "rounded-xl border border-emerald-500/30 bg-emerald-500/10",
  accent: "rounded-xl border border-orange-500/30 bg-orange-500/10",
  info: "rounded-xl border border-sky-500/30 bg-sky-500/10",
} as const;

export type PanelVariant = keyof typeof PANEL_VARIANTS;

/** Class helper for elements that cannot use the `Panel` wrapper (for example a form). */
export function panelClass(variant: PanelVariant = "default") {
  return PANEL_VARIANTS[variant];
}

type PanelProps = React.ComponentProps<"div"> & {
  variant?: PanelVariant;
};

export function Panel({
  variant = "default",
  className,
  ...props
}: PanelProps) {
  return (
    <div className={cn(PANEL_VARIANTS[variant], className)} {...props} />
  );
}

type PanelHeaderSize = "sm" | "md" | "lg";

const PANEL_HEADER_TEXT: Record<
  PanelHeaderSize,
  { title: string; description: string }
> = {
  sm: {
    title: "text-sm font-semibold text-neutral-200",
    description: "text-xs text-neutral-400",
  },
  md: {
    title: "text-base font-semibold text-neutral-100",
    description: "text-sm text-neutral-400",
  },
  lg: {
    title: "text-lg font-semibold text-neutral-100",
    description: "text-sm text-neutral-400",
  },
};

/** Shared uppercase label styling for elements that cannot use `Eyebrow`. */
export const eyebrowClass =
  "text-xs uppercase tracking-widest text-neutral-500";

export function Eyebrow({
  className,
  ...props
}: React.ComponentProps<"p">) {
  return <p className={cn(eyebrowClass, className)} {...props} />;
}

type PanelHeaderProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  size?: PanelHeaderSize;
  className?: string;
};

export function PanelHeader({
  title,
  description,
  action,
  size = "sm",
  className,
}: PanelHeaderProps) {
  return (
    <div
      className={cn("flex items-start justify-between gap-4", className)}
    >
      <div className="min-w-0 space-y-1">
        <h2 className={PANEL_HEADER_TEXT[size].title}>{title}</h2>
        {description ? (
          <p className={PANEL_HEADER_TEXT[size].description}>{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

const CARD_TONES = {
  default: "bg-card/40",
  subtle: "bg-card/30",
  header: "bg-card/60",
  raised: "bg-card/70",
} as const;

type PageCardProps = React.ComponentProps<typeof Card> & {
  tone?: keyof typeof CARD_TONES;
};

/** The common translucent card shell used by page banners and tables. */
export function PageCard({
  tone = "default",
  className,
  ...props
}: PageCardProps) {
  return (
    <Card
      className={cn(
        "overflow-hidden border-border/80 backdrop-blur-[2px]",
        CARD_TONES[tone],
        className,
      )}
      {...props}
    />
  );
}

const ALERT_VARIANTS = {
  info: "border-sky-500/30 bg-sky-500/10 text-sky-200",
  warning: "border-amber-600/30 bg-amber-950/40 text-amber-300",
  danger: "border-red-600/30 bg-red-950/40 text-red-300",
  success: "border-green-600/30 bg-green-950/40 text-green-300",
} as const;

type AlertProps = {
  variant?: keyof typeof ALERT_VARIANTS;
  title?: React.ReactNode;
  titleClassName?: string;
  children?: React.ReactNode;
  className?: string;
};

export function Alert({
  variant = "info",
  title,
  titleClassName,
  children,
  className,
}: AlertProps) {
  return (
    <div
      className={cn(
        "rounded-lg border p-4 text-sm",
        ALERT_VARIANTS[variant],
        className,
      )}
    >
      {title ? (
        <p className={cn("mb-2 font-medium", titleClassName)}>{title}</p>
      ) : null}
      {children}
    </div>
  );
}

type EmptyStateProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
};

export function EmptyState({
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex min-h-[160px] flex-col items-center justify-center gap-2 px-4 py-10 text-center",
        className,
      )}
    >
      <p className="text-sm font-medium text-neutral-300">{title}</p>
      {description ? (
        <p className="max-w-md text-sm text-neutral-400">{description}</p>
      ) : null}
      {action}
    </div>
  );
}

type FieldProps = {
  label: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
};

export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: FieldProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <label
        htmlFor={htmlFor}
        className="block text-sm font-medium text-neutral-200"
      >
        {label}
      </label>
      {children}
      {hint ? <p className="text-sm text-neutral-500">{hint}</p> : null}
    </div>
  );
}

/** Shared control styling for native selects and text fields. */
export const fieldControlClass =
  "w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 disabled:cursor-not-allowed disabled:opacity-50";
