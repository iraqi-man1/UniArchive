import type { ReactNode } from "react";
import { Check, Minus } from "lucide-react";
import { cn } from "../../lib/cn";

export function Checkbox({ checked, onChange, label, indeterminate, className, "aria-label": ariaLabel, disabled }: {
  checked: boolean; onChange: (v: boolean) => void; label?: ReactNode; indeterminate?: boolean; className?: string; "aria-label"?: string; disabled?: boolean;
}) {
  const on = checked || indeterminate;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={(e) => { e.stopPropagation(); onChange(!checked); }}
      className={cn("group inline-flex items-center gap-2 align-middle text-sm outline-none disabled:opacity-50", className)}
    >
      <span
        className={cn(
          "inline-flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] transition-colors group-focus-visible:ring-2 group-focus-visible:ring-ring/40",
          on ? "border-accent bg-accent text-accent-fg" : "border-border-strong bg-surface group-hover:border-accent",
        )}
      >
        {indeterminate ? <Minus className="size-3" strokeWidth={3} /> : checked ? <Check className="size-3" strokeWidth={3} /> : null}
      </span>
      {label}
    </button>
  );
}

export function Radio<V extends string>({ value, options, onChange, className }: {
  value: V; options: { value: V; label: ReactNode; hint?: ReactNode }[]; onChange: (v: V) => void; className?: string;
}) {
  return (
    <div role="radiogroup" className={cn("flex flex-col gap-2", className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)} className="group flex items-start gap-2.5 text-start text-sm outline-none">
            <span className={cn("mt-0.5 inline-flex size-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors group-focus-visible:ring-2 group-focus-visible:ring-ring/40", on ? "border-accent" : "border-border-strong")}>
              {on && <span className="size-2 rounded-full bg-accent" />}
            </span>
            <span>
              <span className="block">{o.label}</span>
              {o.hint && <span className="block text-xs text-muted">{o.hint}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Switch({ checked, onChange, label, hint, className, "aria-label": ariaLabel }: {
  checked: boolean; onChange: (v: boolean) => void; label?: ReactNode; hint?: ReactNode; className?: string; "aria-label"?: string;
}) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={ariaLabel} onClick={() => onChange(!checked)} className={cn("group flex w-full items-center justify-between gap-4 text-start outline-none", className)}>
      {(label || hint) && (
        <span className="min-w-0">
          {label && <span className="block text-sm">{label}</span>}
          {hint && <span className="block text-xs text-muted">{hint}</span>}
        </span>
      )}
      <span className={cn("relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors group-focus-visible:ring-2 group-focus-visible:ring-ring", checked ? "bg-accent" : "bg-border-strong")}>
        <span
          className={cn(
            "absolute size-4 rounded-full bg-white shadow transition-[inset-inline-start]",
            checked ? "start-[18px]" : "start-0.5",
          )}
        />
      </span>
    </button>
  );
}

/** Pick one: the chosen option's bubble is shaded, as on an answer sheet. */
export function Segmented<V extends string>({ value, options, onChange, className }: {
  value: V; options: { value: V; label: ReactNode; title?: string }[]; onChange: (v: V) => void; className?: string;
}) {
  return (
    <div role="radiogroup" className={cn("inline-flex rounded-md border border-border bg-surface-2 p-0.5", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          title={o.title}
          aria-label={typeof o.label === "string" ? undefined : o.title}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[5px] px-2.5 py-1 text-xs font-medium transition-colors",
            value === o.value ? "bg-surface text-fg shadow-sm ring-1 ring-border" : "text-muted hover:text-fg",
          )}
        >
          <span aria-hidden className="u-bubble" />
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Our own slider: a styled range input with a filled track (−100…100 style values centre the fill). */
export function Slider({ value, onChange, min, max, step = 1, centered, className, "aria-label": ariaLabel }: {
  value: number; onChange: (v: number) => void; min: number; max: number; step?: number; centered?: boolean; className?: string; "aria-label"?: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  const mid = centered ? ((0 - min) / (max - min)) * 100 : 0;
  const a = Math.min(pct, mid);
  const b = Math.max(pct, mid);
  return (
    <input
      type="range"
      dir="ltr"
      aria-label={ariaLabel}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      onDoubleClick={() => centered && onChange(0)}
      className={cn("u-range", className)}
      style={{ ["--a" as string]: `${a}%`, ["--b" as string]: `${b}%` }}
    />
  );
}
