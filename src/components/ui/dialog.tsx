import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "../../lib/cn";
import { useT } from "../../lib/i18n";
import { prefersReducedMotion } from "../../lib/prefs";

/**
 * Native <dialog> as a modal: focus trap and top layer for free, our own look.
 * `bare` leaves out the header and padding (the command palette draws its own).
 */
export function Dialog({ open, onClose, title, children, footer, className, wide, bare }: {
  open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; className?: string; wide?: boolean; bare?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const t = useT();
  // What was shown last stays while the closing animation plays (callers often clear their data on close).
  const [shown, setShown] = useState(open);
  const last = useRef({ title, children, footer });
  if (open) last.current = { title, children, footer };
  const c = last.current;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open) {
      d.classList.remove("u-closing");
      setShown(true);
      if (!d.open) d.showModal();
      // React's autoFocus runs before showModal; focus the intended control now.
      const raf = requestAnimationFrame(() => {
        const f = d.querySelector<HTMLElement>("[data-autofocus]") ?? d.querySelector<HTMLElement>("input:not([type=hidden]):not([disabled]), textarea");
        f?.focus();
      });
      return () => cancelAnimationFrame(raf);
    }
    if (!d.open) return setShown(false);
    if (prefersReducedMotion()) {
      d.close();
      return setShown(false);
    }
    d.classList.add("u-closing");
    const h = window.setTimeout(() => {
      d.classList.remove("u-closing");
      d.close();
      setShown(false);
    }, 150);
    return () => window.clearTimeout(h);
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={bare ? undefined : titleId}
      aria-label={bare && typeof title === "string" ? title : undefined}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}
      className={cn("m-auto max-h-[88vh] overflow-visible rounded-xl border border-border bg-surface p-0 text-fg shadow-2xl", wide ? "w-[min(94vw,760px)]" : "w-[min(92vw,520px)]", className)}
    >
      {(open || shown) && (bare ? c.children : (
        <div inert={!open} className="flex max-h-[85vh] flex-col overflow-hidden rounded-[inherit]">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
            <h2 id={titleId} className="text-base font-semibold">{c.title}</h2>
            <button type="button" onClick={onClose} aria-label={t("common.close")} className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg">
              <X className="size-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{c.children}</div>
          {c.footer && <div className="flex items-center justify-end gap-2 border-t border-border bg-surface-2/50 px-5 py-3">{c.footer}</div>}
        </div>
      ))}
    </dialog>
  );
}
