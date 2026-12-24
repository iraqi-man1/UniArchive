import { cn } from "../../lib/cn";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("u-skel h-4", className)} />;
}

/** Placeholder of a table: its header row and the lines under it. */
export function TableSkeleton({ rows = 6, cols = 4, className }: { rows?: number; cols?: number; className?: string }) {
  return (
    <div role="status" aria-busy className={cn("overflow-hidden rounded-lg border border-border bg-surface", className)}>
      <div className="flex gap-4 border-b border-border bg-surface-2/60 px-5 py-3">
        {Array.from({ length: cols }, (_, i) => <Skeleton key={i} className="h-3 flex-1" />)}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex items-center gap-4 border-b border-border px-5 py-3.5 last:border-0">
          {Array.from({ length: cols }, (_, c) => <Skeleton key={c} className={cn("h-3.5 flex-1", c === 0 && "max-w-40", (r + c) % 3 === 0 && "max-w-24")} />)}
        </div>
      ))}
    </div>
  );
}

/** Placeholder of a typical page: header, stat tiles and a table. */
export function PageSkeleton({ stats = 4, rows = 6 }: { stats?: number; rows?: number }) {
  return (
    <div className="u-fade">
      <div className="mb-6 border-b border-border pb-5">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="mt-3 h-4 w-96 max-w-full" />
      </div>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: stats }, (_, i) => (
          <div key={i} className="rounded-lg border border-border bg-surface p-4">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="mt-4 h-7 w-16" />
          </div>
        ))}
      </div>
      <TableSkeleton rows={rows} />
    </div>
  );
}
