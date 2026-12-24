import { X, type LucideIcon } from "lucide-react";
import { cn } from "../../lib/cn";
import { useT } from "../../lib/i18n";
import { usePrefs } from "../../lib/prefs";

/** A floating bar that rises from the bottom while rows are selected (above the dock when that is the navigation). */
export function SelectionBar({ count, actions, onClear }: {
  count: number; onClear: () => void; actions: { label: string; icon: LucideIcon; onClick: () => void; danger?: boolean }[];
}) {
  const t = useT();
  const lift = usePrefs((s) => s.nav.position === "bottom" && s.nav.size !== "auto");
  return (
    <div className={cn("no-print pointer-events-none fixed inset-x-0 z-40 flex justify-center", lift ? "bottom-28" : "bottom-6")}>
      <div className="u-rise pointer-events-auto flex items-center gap-1 rounded-2xl border border-border bg-surface/95 p-1.5 shadow-2xl backdrop-blur-md">
        <span key={count} className="u-pop tabular flex h-8 min-w-8 items-center justify-center rounded-xl bg-accent px-2.5 text-sm font-bold text-accent-fg">{count}</span>
        <span className="px-2 text-sm text-muted">{t("common.selected")}</span>
        <span className="mx-1 h-6 w-px bg-border" />
        {actions.map((a) => (
          <button key={a.label} type="button" onClick={a.onClick} className={cn("u-press flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm hover:bg-surface-2", a.danger ? "text-danger" : "text-fg")}>
            <a.icon className="size-4" />
            {a.label}
          </button>
        ))}
        <span className="mx-1 h-6 w-px bg-border" />
        <button type="button" onClick={onClear} title={t("common.clear")} aria-label={t("common.clear")} className="u-press flex size-8 items-center justify-center rounded-xl text-muted hover:bg-surface-2 hover:text-fg">
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
