import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Archive, Info, X } from "lucide-react";
import { cn } from "../../lib/cn";
import { useT } from "../../lib/i18n";
import { isTauri } from "../../lib/native";
import { usePrefs } from "../../lib/prefs";
import { useRouter } from "../../lib/router";
import { useConfirm, useJobs, useMenu, useOverlay, useToasts } from "../../lib/ui";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { Input } from "../ui/input";
import { zoomFactor } from "../ui/popover";

/* ───────────── Toasts ───────────── */
export function Toaster() {
  const { toasts, dismiss } = useToasts();
  const t = useT();
  return (
    <div className="no-print pointer-events-none fixed bottom-4 end-4 z-[950] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite">
      {toasts.map((x) => (
        <div
          key={x.id}
          role={x.tone === "error" ? "alert" : "status"}
          className={cn("pointer-events-auto relative flex items-start gap-2.5 overflow-hidden rounded-lg border bg-surface px-3.5 py-3 text-sm shadow-lg", x.leaving ? "u-toast-out" : "u-toast-in", x.tone === "error" ? "border-danger/30" : "border-border")}
        >
          {x.tone === "error" ? <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" /> : x.tone === "info" ? <Info className="mt-0.5 size-4 shrink-0 text-accent" /> : <DrawnCheck />}
          <span className="min-w-0 flex-1 break-words text-fg" dir="auto">{x.text}</span>
          {x.action && (
            <button type="button" onClick={() => { x.action!.run(); dismiss(x.id); }} className="u-press -my-1 shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-accent-strong hover:bg-accent-soft">
              {x.action.label}
            </button>
          )}
          <button type="button" aria-label={t("common.close")} onClick={() => dismiss(x.id)} className="-m-1 shrink-0 rounded p-1 text-muted hover:bg-surface-2 hover:text-fg">
            <X className="size-3.5" />
          </button>
          {/* Time left */}
          <span className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-accent/40 rtl:origin-right" style={{ animation: `u-grow-x ${x.ms}ms linear reverse both` }} />
        </div>
      ))}
    </div>
  );
}

/** Success mark that draws itself: every finished operation ends with it. */
function DrawnCheck() {
  return (
    <svg viewBox="0 0 20 20" className="mt-0.5 size-[18px] shrink-0" aria-hidden>
      <circle cx="10" cy="10" r="8.5" fill="var(--success-soft)" stroke="var(--success)" strokeWidth="1.6" className="u-draw" style={{ ["--len" as string]: 54, transform: "rotate(-90deg)", transformOrigin: "10px 10px" }} />
      <path d="M6 10.4 L8.8 13 L14 7.4" fill="none" stroke="var(--success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="u-draw" style={{ ["--len" as string]: 13, animationDelay: "280ms" }} />
    </svg>
  );
}

/* ───────────── Confirm ───────────── */
export function ConfirmHost() {
  const { req, close } = useConfirm();
  const t = useT();
  const [typed, setTyped] = useState("");
  useEffect(() => setTyped(""), [req]);
  const blocked = !!req?.typeToConfirm && typed.trim() !== req.typeToConfirm;
  return (
    <Dialog
      open={!!req}
      onClose={() => close(false)}
      title={req?.title ?? ""}
      className="w-[min(92vw,440px)]"
      footer={
        <>
          <Button variant="ghost" onClick={() => close(false)}>{t("common.cancel")}</Button>
          <Button variant={req?.danger ? "danger" : "primary"} className={req?.danger ? "border-danger bg-danger text-white hover:bg-danger/90 dark:text-black" : undefined} disabled={blocked} onClick={() => close(true)} data-autofocus={!req?.typeToConfirm || undefined}>
            {req?.confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-3 text-sm leading-relaxed">
        {req?.danger && <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-danger-soft text-danger"><AlertTriangle className="size-4.5" /></span>}
        <div className="flex min-w-0 flex-1 flex-col gap-3 pt-1.5">
          {req?.body}
          {req?.typeToConfirm && <Input autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={req.typeToConfirm} onKeyDown={(e) => e.key === "Enter" && !blocked && close(true)} />}
        </div>
      </div>
    </Dialog>
  );
}

/* ───────────── Context menu ───────────── */
export function ContextMenuHost() {
  const { x, y, items, close } = useMenu();
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: 0, top: 0, origin: "top left" });
  const [active, setActive] = useState(-1);

  useLayoutEffect(() => {
    if (!items || !ref.current) return;
    const z = zoomFactor();
    const w = ref.current.offsetWidth, h = ref.current.offsetHeight;
    const vw = window.innerWidth / z, vh = window.innerHeight / z;
    const rtl = document.documentElement.dir === "rtl";
    let left = x / z - (rtl ? w : 0);
    let top = y / z;
    let ox = rtl ? "right" : "left", oy = "top";
    if (left + w > vw - 6) { left = x / z - w; ox = "right"; }
    if (left < 6) { left = x / z; ox = "left"; }
    if (top + h > vh - 6) { top = Math.max(6, y / z - h); oy = "bottom"; }
    setPos({ left, top, origin: `${oy} ${ox}` });
    setActive(-1);
  }, [items, x, y]);

  useEffect(() => {
    if (!items) return;
    const off = (e: Event) => { if (!ref.current?.contains(e.target as Node)) close(); };
    const key = (e: KeyboardEvent) => {
      const real = items.filter((i): i is Exclude<typeof i, "sep"> => i !== "sep");
      if (e.key === "Escape") { e.stopPropagation(); close(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % real.length); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + real.length) % real.length); }
      else if (e.key === "Enter" && active >= 0) { e.preventDefault(); const it = real[active]; if (it && typeof it !== "string" && !it.disabled) { close(); it.run(); } }
    };
    document.addEventListener("pointerdown", off, true);
    document.addEventListener("keydown", key, true);
    window.addEventListener("blur", close);
    window.addEventListener("resize", close);
    document.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("pointerdown", off, true);
      document.removeEventListener("keydown", key, true);
      window.removeEventListener("blur", close);
      window.removeEventListener("resize", close);
      document.removeEventListener("scroll", close, true);
    };
  }, [items, close, active]);

  if (!items) return null;
  let idx = -1;
  return createPortal(
    <div
      ref={ref}
      role="menu"
      className="u-menu fixed z-[980] min-w-[210px] overflow-hidden rounded-xl border border-border bg-surface/95 p-1 text-sm text-fg shadow-2xl backdrop-blur-md"
      style={{ left: pos.left, top: pos.top, transformOrigin: pos.origin }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {items.map((it, i) => {
        if (it === "sep") return <div key={i} className="mx-2 my-1 border-t border-border" />;
        idx++;
        const my = idx;
        return (
          <button
            key={i}
            type="button"
            role="menuitem"
            disabled={it.disabled}
            onPointerEnter={() => setActive(my)}
            onClick={() => { close(); it.run(); }}
            className={cn(
              "u-menu-item flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-start outline-none transition-colors disabled:opacity-40 [&_svg]:size-4",
              active === my && "bg-surface-2",
              it.danger ? "text-danger" : "text-fg",
            )}
            style={{ animationDelay: `${Math.min(i, 10) * 18}ms` }}
          >
            <span className={cn("size-4 shrink-0", !it.danger && "text-muted")}>{it.icon}</span>
            <span className="flex-1 truncate" dir="auto">{it.label}</span>
            {it.shortcut && <span className="ms-6 text-2xs text-muted" dir="ltr">{it.shortcut}</span>}
          </button>
        );
      })}
    </div>,
    document.body,
  );
}

/* ───────────── Tooltip layer: every [title] becomes a custom bubble ───────────── */
export function TooltipLayer() {
  const [tip, setTip] = useState<{ text: string; x: number; y: number; below: boolean; host: HTMLElement } | null>(null);
  const timer = useRef<number>(0);
  const cur = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const hide = () => { window.clearTimeout(timer.current); cur.current = null; setTip(null); };
    const over = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      let el = (e.target as HTMLElement | null)?.closest?.("[title],[data-tip]") as HTMLElement | null;
      if (!el) { if (cur.current) hide(); return; }
      // Move the native title away so the browser tooltip never shows.
      if (el.hasAttribute("title")) {
        const v = el.getAttribute("title") ?? "";
        el.removeAttribute("title");
        if (v) el.dataset.tip = v;
      }
      if (!el.dataset.tip) return;
      if (cur.current === el) return;
      hide();
      cur.current = el;
      const target = el;
      timer.current = window.setTimeout(() => {
        if (cur.current !== target || !target.isConnected) return;
        const z = zoomFactor();
        const r = target.getBoundingClientRect();
        const below = r.top / z < 48;
        setTip({ text: target.dataset.tip!, x: (r.left + r.width / 2) / z, y: below ? r.bottom / z + 8 : r.top / z - 8, below, host: (target.closest("dialog[open]") as HTMLElement | null) ?? document.body });
      }, 380);
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("pointerdown", hide, true);
    document.addEventListener("scroll", hide, true);
    window.addEventListener("blur", hide);
    document.addEventListener("keydown", hide);
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerdown", hide, true);
      document.removeEventListener("scroll", hide, true);
      window.removeEventListener("blur", hide);
      document.removeEventListener("keydown", hide);
    };
  }, []);

  const ref = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  useLayoutEffect(() => {
    if (!tip || !ref.current) return;
    const w = ref.current.offsetWidth;
    const vw = window.innerWidth / zoomFactor();
    const left = tip.x - w / 2;
    setShift(left < 6 ? 6 - left : left + w > vw - 6 ? vw - 6 - (left + w) : 0);
  }, [tip]);

  if (!tip) return null;
  return createPortal(
    <div
      ref={ref}
      role="tooltip"
      dir="auto"
      className="pointer-events-none fixed z-[1000] w-max max-w-72 rounded-md bg-[#12241c] px-2.5 py-1.5 text-xs leading-snug text-white shadow-lg"
      style={{ left: tip.x + shift, top: tip.y, translate: `-50% ${tip.below ? "0" : "-100%"}` }}
    >
      {tip.text}
    </div>,
    tip.host,
  );
}

/* ───────────── Job bar ───────────── */
/** Long jobs at the top of every page: a thin bar across the window, and a small pill for each job with its
 *  percentage and a stop button. The pills sit under the navigation, never over its buttons. */
export function JobBar() {
  const jobs = useJobs((s) => s.jobs);
  const cancel = useJobs((s) => s.cancel);
  const t = useT();
  const nav = usePrefs((s) => s.nav);
  const focus = useRouter((s) => s.focus);
  const [, force] = useState(0);
  useEffect(() => {
    if (!jobs.length) return;
    const i = window.setInterval(() => force((n) => n + 1), 1000);
    return () => window.clearInterval(i);
  }, [jobs.length]);
  if (!jobs.length) return null;
  const pctOf = (j: { done: number; total: number }) => (j.total ? Math.round((j.done / j.total) * 100) : 0);
  const under = !focus && nav.position === "top" && nav.size !== "auto" ? "top-16" : isTauri ? "top-11" : "top-3";
  return (
    <>
      <div className="no-print pointer-events-none fixed inset-x-0 top-0 z-[940] h-[3px] overflow-hidden bg-accent/15" aria-hidden>
        <div className="h-full bg-accent transition-[width] duration-500" style={{ width: `${pctOf(jobs[0])}%` }} />
        <div className="absolute inset-y-0 left-0 w-24 animate-[u-splash-bar_1.2s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-white/70 to-transparent" />
      </div>
      <div className={cn("no-print pointer-events-none fixed inset-x-0 z-[940] flex flex-col items-center gap-2", under)}>
        {jobs.map((j) => {
          const pct = pctOf(j);
          const el = (Date.now() - j.startedAt) / 1000;
          const left = j.done > 0 ? Math.max(0, Math.round((el / j.done) * (j.total - j.done))) : null;
          return (
            <div key={j.id} role="status" className="u-scale-in pointer-events-auto flex items-center gap-2.5 rounded-full border border-border bg-surface/95 py-1.5 pe-2 ps-3 text-xs shadow-lg backdrop-blur">
              <span className="relative flex size-5 shrink-0 items-center justify-center">
                <svg viewBox="0 0 20 20" className="absolute inset-0 -rotate-90">
                  <circle cx="10" cy="10" r="8" fill="none" stroke="var(--surface-2)" strokeWidth="2.5" />
                  <circle cx="10" cy="10" r="8" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray={50.3} strokeDashoffset={50.3 * (1 - pct / 100)} style={{ transition: "stroke-dashoffset 500ms" }} />
                </svg>
                <Archive className="size-2.5 text-accent" />
              </span>
              <span className="max-w-56 truncate font-medium" dir="auto">{j.label}</span>
              <span className="tabular font-semibold text-accent-strong" dir="ltr">{pct}%</span>
              <span className="tabular text-muted" dir="ltr">{j.done}/{j.total}</span>
              {left !== null && <span className="text-muted">{t("job.left", { t: left > 60 ? `${Math.ceil(left / 60)} min` : `${left} s` })}</span>}
              <button type="button" aria-label={t("job.cancel")} title={t("job.cancel")} onClick={() => cancel(j.id)} className="rounded-full p-1 text-muted hover:bg-surface-2 hover:text-fg">
                <X className="size-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}

/* ───────────── Zoom indicator ───────────── */
export function ZoomIndicator() {
  const [z, setZ] = useState<number | null>(null);
  useEffect(() => {
    let tm = 0;
    const on = (e: Event) => {
      setZ((e as CustomEvent<number>).detail);
      window.clearTimeout(tm);
      tm = window.setTimeout(() => setZ(null), 1000);
    };
    window.addEventListener("uniarchive:zoom", on);
    return () => window.removeEventListener("uniarchive:zoom", on);
  }, []);
  if (z === null) return null;
  return (
    <div className="no-print pointer-events-none fixed inset-x-0 top-6 z-[960] flex justify-center">
      <span key={z} className="u-pop tabular rounded-full bg-fg/85 px-4 py-1.5 text-sm font-semibold text-canvas shadow-xl" dir="ltr">{z}%</span>
    </div>
  );
}

/* ───────────── Celebrate (after a big job) ───────────── */
const BUBBLES = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2 + (i % 2) * 0.2;
  const d = 92 + (i % 3) * 26;
  return { dx: Math.cos(a) * d, dy: Math.sin(a) * d, s: 10 + (i % 4) * 4, filled: i % 3 !== 0, delay: 380 + (i % 5) * 40 };
});

export function Celebrate() {
  const c = useOverlay((s) => s.celebrate);
  const set = useOverlay((s) => s.set);
  const t = useT();
  useEffect(() => {
    if (!c) return;
    const close = () => set({ celebrate: null });
    const tm = window.setTimeout(close, 3200);
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", key);
    return () => { window.clearTimeout(tm); window.removeEventListener("keydown", key); };
  }, [c, set]);
  if (!c) return null;
  const close = () => set({ celebrate: null });
  return createPortal(
    <div className="fixed inset-0 z-[970] flex items-center justify-center p-4">
      <div className="u-fade absolute inset-0 bg-[rgb(10_14_20/0.45)] backdrop-blur-[5px]" aria-hidden onMouseDown={close} />
      <div role="dialog" aria-modal className="u-pop relative w-[min(440px,100%)] rounded-2xl border border-border bg-surface px-7 pb-6 pt-8 text-center shadow-2xl">
        {/* The check, with a ring wave and bursting bubbles. */}
        <div className="relative mx-auto mb-4 size-[104px]">
          <span className="u-ring absolute inset-0 rounded-full border-4 border-success/50" style={{ animationDelay: "350ms" }} />
          {BUBBLES.map((b, i) => (
            <span key={i} className={cn("u-burst absolute left-1/2 top-1/2 rounded-full border-2", b.filled ? "border-accent bg-accent" : "border-success")}
              style={{ width: b.s, height: b.s, ["--dx" as string]: `${b.dx}px`, ["--dy" as string]: `${b.dy}px`, animationDelay: `${b.delay}ms` }} />
          ))}
          <svg viewBox="0 0 104 104" className="relative size-full">
            <circle cx="52" cy="52" r="46" fill="var(--success-soft)" className="u-fade" />
            <circle cx="52" cy="52" r="46" fill="none" stroke="var(--success)" strokeWidth="5" strokeLinecap="round" className="u-draw" style={{ ["--len" as string]: 290, transform: "rotate(-90deg)", transformOrigin: "52px 52px" }} />
            <path d="M32 54 L46 67 L73 39" fill="none" stroke="var(--success)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" className="u-draw" style={{ ["--len" as string]: 64, animationDelay: "420ms" }} />
          </svg>
        </div>
        <h2 className="u-fade font-display text-2xl font-semibold" style={{ animationDelay: "250ms" }}>{c.title}</h2>
        <p className="u-fade mt-1.5 text-sm text-muted" style={{ animationDelay: "320ms" }}>{c.body}</p>
        {c.stats && (
          <div className="u-stagger mt-5 grid grid-flow-col auto-cols-fr gap-2">
            {c.stats.map((s) => (
              <div key={s.label} className="rounded-xl border border-border bg-surface-2/60 px-2 py-2.5">
                <span className="tabular block text-2xl font-bold leading-none">{s.value}</span>
                <span className="mt-1 block text-xs text-muted">{s.label}</span>
              </div>
            ))}
          </div>
        )}
        <div className="u-fade mt-6 flex justify-center" style={{ animationDelay: "500ms" }}>
          <button type="button" onClick={close} className="u-press h-10 rounded-lg px-3 text-sm text-muted hover:bg-surface-2 hover:text-fg">{t("common.close")}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}