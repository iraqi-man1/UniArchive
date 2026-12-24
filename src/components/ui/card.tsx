import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/cn";

export function Card({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-lg border border-border bg-surface", className)} {...p} />;
}

export function CardHeader({ title, description, actions, className }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-h-[54px] justify-between gap-4 border-b border-border px-5 py-3", description ? "items-start" : "items-center", className)}>
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-fg">{title}</h2>
        {description && <div className="mt-0.5 text-sm text-muted">{description}</div>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

export function CardBody({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5", className)} {...p} />;
}

/** Key figures in one bar, divided by hairlines. Cells share the width and wrap. */
export function StatBar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap gap-px overflow-hidden rounded-lg border border-border bg-border", className)}>{children}</div>;
}

/** One figure of a StatBar. With `onClick` it opens the page behind the figure. */
export function StatCell({ label, value, onClick, tone }: { label: ReactNode; value: ReactNode; onClick?: () => void; tone?: "warning" }) {
  const cls = cn("min-w-0 flex-1 basis-[132px] bg-surface px-4 py-3 text-start", onClick && "transition-colors hover:bg-surface-2 focus-visible:-outline-offset-2");
  const body = (
    <>
      <span className="block truncate text-xs text-muted">{label}</span>
      <span className={cn("tabular mt-0.5 block text-xl font-semibold leading-7", tone === "warning" && "text-warning")}>{value}</span>
    </>
  );
  return onClick ? <button type="button" onClick={onClick} className={cls}>{body}</button> : <div className={cls}>{body}</div>;
}

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border pb-4">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-semibold leading-snug text-fg">{title}</h1>
        {subtitle && <p className="mt-1 max-w-3xl text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Page({ children, className, dockPad }: { children: ReactNode; className?: string; dockPad?: boolean }) {
  return <div className={cn("page-container u-page mx-auto max-w-[1680px] px-6 py-6 lg:px-8 lg:py-8 2xl:px-12", dockPad && "pb-24 lg:pb-28", className)}>{children}</div>;
}
