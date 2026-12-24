import { useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn, dateFromIso, isoFromDate, todayISO } from "../../lib/cn";
import { useT } from "../../lib/i18n";
import { usePrefs } from "../../lib/prefs";
import { Popover } from "./popover";

/** Custom calendar. Week starts on Saturday in Arabic (Iraq), Monday in English. */
export function DatePicker({
  value, onChange, placeholder, clearable, className, size = "md", id, "aria-label": ariaLabel,
}: {
  value: string | null;
  onChange: (v: string | null) => void;
  placeholder?: string;
  clearable?: boolean;
  className?: string;
  size?: "sm" | "md";
  id?: string;
  "aria-label"?: string;
}) {
  const t = useT();
  const lang = usePrefs((s) => s.lang);
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => dateFromIso(value ?? todayISO()));
  const [mode, setMode] = useState<"days" | "years">("days");
  const firstDay = lang === "ar" ? 6 : 1;
  const locale = lang === "ar" ? "ar-IQ-u-nu-latn" : "en-GB";

  /** The days of the month, after the empty places of its first week. */
  const cells = useMemo<(Date | null)[]>(() => {
    const y = view.getFullYear(), m = view.getMonth();
    const offset = (new Date(y, m, 1).getDay() - firstDay + 7) % 7;
    const days = new Date(y, m + 1, 0).getDate();
    return [...Array<null>(offset).fill(null), ...Array.from({ length: days }, (_, i) => new Date(y, m, i + 1))];
  }, [view, firstDay]);

  const dayNames = useMemo(() => {
    const f = new Intl.DateTimeFormat(locale, { weekday: "narrow" });
    return Array.from({ length: 7 }, (_, i) => f.format(new Date(2024, 0, (firstDay + i) % 7))); // 2024-01-0w falls on weekday w
  }, [locale, firstDay]);

  const monthLabel = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(view);
  const today = todayISO();
  const shift = (n: number) => setView((v) => new Date(v.getFullYear(), v.getMonth() + n, 1));
  const Prev = lang === "ar" ? ChevronRight : ChevronLeft;
  const Next = lang === "ar" ? ChevronLeft : ChevronRight;

  const choose = (d: Date) => {
    onChange(isoFromDate(d));
    setOpen(false);
    btn.current?.focus();
  };

  return (
    <>
      <button
        id={id}
        ref={btn}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setView(dateFromIso(value ?? todayISO()));
          setMode("days");
          setOpen((o) => !o);
        }}
        className={cn(
          "inline-flex w-full items-center justify-between gap-2 rounded-md border border-border-strong bg-surface px-3 text-start text-sm outline-none transition-colors hover:border-border-strong focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-ring/40",
          open && "border-accent ring-2 ring-ring/30",
          size === "sm" ? "h-8 text-sm" : "h-9",
          className,
        )}
      >
        <span className={cn("tabular min-w-0 flex-1 truncate", !value && "text-muted")}>{value ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(dateFromIso(value)) : (placeholder ?? t("common.choose"))}</span>
        <CalendarDays className="size-4 shrink-0 text-muted" />
      </button>
      <Popover anchor={btn} open={open} onClose={() => setOpen(false)} width={280} className="rounded-xl p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <button type="button" aria-label={t("common.back")} onClick={() => (mode === "days" ? shift(-1) : setView((v) => new Date(v.getFullYear() - 12, v.getMonth(), 1)))} className="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-fg">
            <Prev className="size-4" />
          </button>
          <button type="button" onClick={() => setMode((m) => (m === "days" ? "years" : "days"))} className="rounded-md px-2 py-1 text-sm font-semibold hover:bg-surface-2">
            {mode === "days" ? monthLabel : `${view.getFullYear() - 6} – ${view.getFullYear() + 5}`}
          </button>
          <button type="button" aria-label={t("common.forward")} onClick={() => (mode === "days" ? shift(1) : setView((v) => new Date(v.getFullYear() + 12, v.getMonth(), 1)))} className="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-fg">
            <Next className="size-4" />
          </button>
        </div>
        {mode === "days" ? (
          <div role="grid" className="grid grid-cols-7 gap-0.5 text-center">
            {dayNames.map((d, i) => (
              <div key={i} className="py-1 text-2xs font-medium text-muted">{d}</div>
            ))}
            {cells.map((d, i) => {
              if (!d) return <span key={i} />;
              const iso = isoFromDate(d);
              const sel = iso === value;
              return (
                <button
                  key={i}
                  type="button"
                  role="gridcell"
                  aria-selected={sel}
                  onClick={() => choose(d)}
                  className={cn(
                    "tabular h-8 rounded-md text-xs transition-colors hover:bg-surface-2",
                    iso === today && "font-bold text-accent-strong",
                    sel && "bg-accent text-accent-fg hover:bg-accent-hover",
                  )}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1">
            {Array.from({ length: 12 }, (_, i) => view.getFullYear() - 6 + i).map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => { setView(new Date(y, view.getMonth(), 1)); setMode("days"); }}
                className={cn("tabular h-9 rounded-md text-sm transition-colors hover:bg-surface-2", y === view.getFullYear() && "bg-accent-soft font-semibold text-accent-strong")}
              >
                {y}
              </button>
            ))}
          </div>
        )}
        <div className="mt-2 flex justify-between border-t border-border pt-2">
          <button type="button" onClick={() => choose(new Date())} className="rounded-md px-2 py-1 text-xs font-medium text-accent-strong hover:bg-accent-soft">
            {t("common.today")}
          </button>
          {clearable && value && (
            <button type="button" onClick={() => { onChange(null); setOpen(false); btn.current?.focus(); }} className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted hover:bg-surface-2">
              <X className="size-3.5" />
              {t("common.clear")}
            </button>
          )}
        </div>
      </Popover>
    </>
  );
}
