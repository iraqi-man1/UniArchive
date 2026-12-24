import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

/** Line illustration for empty pages: an archive box with a document floating above it, and the page's own icon on a
 *  badge. UniOMR draws an answer sheet here; the frame around it is the same. */
export function ArchiveArt({ icon, className }: { icon?: ReactNode; className?: string }) {
  return (
    <div className={cn("relative mx-auto h-[118px] w-[150px]", className)} aria-hidden>
      <div className="absolute inset-x-6 bottom-1 h-3 rounded-[50%] bg-fg/[0.06] blur-[2px]" />
      <svg viewBox="0 0 150 118" className="absolute inset-0 size-full" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <g className="u-float">
          <rect x="48" y="6" width="54" height="66" rx="6" />
          <rect x="57" y="16" width="26" height="5" rx="2.5" fill="var(--accent)" stroke="none" />
          <path d="M58 30h34M58 38h34M58 46h20" fill="none" stroke="var(--border)" strokeWidth="4" className="u-draw" style={{ ["--len" as string]: 40 }} />
        </g>
        <path d="M27 64h96v36a8 8 0 0 1-8 8H35a8 8 0 0 1-8-8z" />
        <rect x="22" y="56" width="106" height="14" rx="4" />
        <rect x="63" y="80" width="24" height="7" rx="3.5" fill="var(--accent)" stroke="none" />
      </svg>
      {icon && <span className="absolute bottom-0 end-1 flex size-10 items-center justify-center rounded-xl border border-border bg-surface text-accent shadow-sm [&_svg]:size-5">{icon}</span>}
    </div>
  );
}

const DOTS = [[6, 20, 5], [92, 8, 4], [80, 70, 6], [14, 78, 3], [50, 0, 3]];

/** An empty page: an illustration, what to do, and the way to start. */
export function EmptyState({ icon, title, body, action, className }: { icon?: ReactNode; title: ReactNode; body?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("u-fade relative flex flex-col items-center justify-center gap-3 overflow-hidden px-6 py-12 text-center", className)}>
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-6 size-64 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--accent)_13%,transparent),transparent_68%)]" />
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-10 h-28 w-56 -translate-x-1/2">
        {DOTS.map(([x, y, r], i) => (
          <span key={i} className="u-float absolute rounded-full bg-accent/25" style={{ left: `${x}%`, top: `${y}%`, width: r * 2, height: r * 2, animationDelay: `${i * 0.6}s` }} />
        ))}
      </div>
      <ArchiveArt icon={icon} className="relative" />
      <div className="relative mt-1 text-base font-semibold text-fg">{title}</div>
      {body && <p className="relative max-w-md text-sm text-muted">{body}</p>}
      {action && <div className="relative">{action}</div>}
    </div>
  );
}
