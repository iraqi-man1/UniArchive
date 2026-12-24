import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDownCircle, Check, ChevronsLeft, Eye, EyeOff, Hand, Minus, Moon, Pin, Plus, Search, Sun, type LucideIcon } from "lucide-react";
import { cn } from "../../lib/cn";
import { useT, type TKey } from "../../lib/i18n";
import { APP_VERSION } from "../../lib/native";
import { NAV_GROUPS, UNHIDEABLE, prefersReducedMotion, resolvedTheme, usePrefs, type PageId } from "../../lib/prefs";
import { useRouter } from "../../lib/router";
import { useData } from "../../lib/store";
import { openMenu, useOverlay } from "../../lib/ui";
import { useUpdates } from "../../lib/updates";
import { CountBadge, PAGE_ICON, PAGE_LABEL, useBadges, useFlip, useLongPress, useNavGroups } from "./nav-model";
import { BrandMark } from "../BrandMark";
import { WindowButtons, hasWindowButtons } from "./window-buttons";

type Variant = "top" | "side";

/** Which nav key is active for the current route. */
export function useActiveKey(): string {
  const route = useRouter((s) => s.route);
  const lastDoc = usePrefs((s) => s.lastDocId);
  const pin = usePrefs((s) => s.nav.pinLast);
  if (route.page === "doc") return pin && route.id === lastDoc ? "pinned" : "documents";
  if (route.page === "newDoc") return route.kind === "outgoing" ? "outgoing" : route.kind === "incoming" ? "incoming" : "documents";
  return route.page;
}

export function toggleTheme() {
  const s = usePrefs.getState();
  s.set("theme", resolvedTheme() === "dark" ? "light" : "dark");
}

function ThemeIcon({ className }: { className?: string }) {
  usePrefs((s) => s.theme);
  const dark = resolvedTheme() === "dark";
  const I = dark ? Sun : Moon;
  return <I key={dark ? "sun" : "moon"} className={cn("u-pop", className)} />;
}

/* ───────────── What every navigation item does, whatever it looks like ───────────── */
export interface NavEntry {
  id: string; label: string; Icon: LucideIcon; badge?: number; onClick: () => void; hideable?: boolean; hidden?: boolean; pin?: boolean;
}

/** Click, right-click, long-press to arrange, drag to reorder, and the small hide / show button. `box` goes on the
 *  element that moves, `press` on the one that is pressed (the dock uses one element for both). */
export function useNavItem({ id, label, active, group, hideable, hidden, onClick, index = 0, ringClass }: NavEntry & { active: boolean; group?: string; index?: number; ringClass?: string }) {
  const arrange = useOverlay((s) => s.arrange);
  const setOverlay = useOverlay((s) => s.set);
  const t = useT();
  const lp = useLongPress(() => setOverlay({ arrange: true }));
  const setNav = usePrefs((s) => s.setNav);

  const toggleHidden = () => {
    const cur = usePrefs.getState().nav.hidden;
    setNav({ hidden: cur.includes(id as PageId) ? cur.filter((x) => x !== id) : [...cur, id as PageId] });
  };

  const box = {
    "data-flip": id,
    ...(group && arrange
      ? {
          draggable: true,
          onDragStart: (e: React.DragEvent) => {
            (window as unknown as { __navDrag?: string }).__navDrag = `${group}:${id}`;
            e.dataTransfer.setData("text/x-nav", `${group}:${id}`);
            e.dataTransfer.effectAllowed = "move";
          },
          onDragOver: (e: React.DragEvent) => { if (e.dataTransfer.types.includes("text/x-nav")) e.preventDefault(); },
          onDragEnter: (e: React.DragEvent) => {
            e.preventDefault();
            const src = (window as unknown as { __navDrag?: string }).__navDrag;
            if (!src) return;
            const [g, from] = src.split(":");
            if (g !== group || from === id) return;
            const nav = usePrefs.getState().nav;
            const order = [...nav.order[group]];
            const a = order.indexOf(from as PageId), b = order.indexOf(id as PageId);
            if (a < 0 || b < 0) return;
            [order[a], order[b]] = [order[b], order[a]];
            setNav({ order: { ...nav.order, [group]: order } });
          },
          onDrop: (e: React.DragEvent) => e.preventDefault(),
        }
      : {}),
  };

  const press = {
    "data-nav": id,
    "data-active": active || undefined,
    "aria-current": active ? ("page" as const) : undefined,
    "aria-label": label,
    onClick: (e: React.MouseEvent) => {
      if (lp.firedRef.current?.fired) { e.preventDefault(); lp.firedRef.current = null; return; }
      if (!arrange) onClick();
    },
    onContextMenu: (e: React.MouseEvent) =>
      openMenu(e, [
        { label: t("common.open"), run: onClick },
        ...(group && hideable ? [{ label: t(hidden ? "nav.show" : "nav.hide"), icon: hidden ? <Eye /> : <EyeOff />, run: toggleHidden }] : []),
        { label: t("nav.arrange"), run: () => setOverlay({ arrange: true }) },
      ]),
    ...(group ? lp.handlers : {}),
  };

  const extras = (
    <>
      {lp.progress > 0.12 && <span className="press-ring pointer-events-none absolute -inset-1 rounded-[inherit]" style={{ ["--p" as string]: lp.progress }} />}
      {arrange && hideable && (
        <span
          role="button"
          aria-label={t(hidden ? "nav.show" : "nav.hide")}
          title={t(hidden ? "nav.show" : "nav.hide")}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); toggleHidden(); }}
          className={cn("u-pop absolute -top-1.5 -start-1.5 z-20 flex size-[18px] items-center justify-center rounded-full text-white shadow ring-2 dark:text-black", hidden ? "bg-success" : "bg-danger", ringClass ?? "ring-sidebar")}
        >
          {hidden ? <Plus className="size-3" strokeWidth={3} /> : <Minus className="size-3" strokeWidth={3} />}
        </span>
      )}
    </>
  );
  const look = arrange && group ? cn(index % 2 ? "u-jiggle-b" : "u-jiggle", hidden && "opacity-40") : undefined;
  return { box, press, extras, look, arrange };
}

/* ───────────── One item of the top bar or the side bar ───────────── */
function NavItem({ variant, mini, compact, tight, ...item }: NavEntry & {
  variant: Variant; mini?: boolean; active: boolean; compact?: boolean; tight?: boolean; group?: string; index?: number;
}) {
  const { label, Icon, active, badge, pin } = item;
  const { box, press, extras, look } = useNavItem(item);
  const iconTone = active ? "text-accent-on-dark" : pin ? "text-sidebar-muted" : "text-sidebar-muted group-hover:text-sidebar-fg";
  const focus = "outline-none transition-colors focus-visible:outline-2 focus-visible:outline-accent-on-dark";

  if (variant === "top") {
    const small = compact && !active;
    return (
      <div className="relative shrink-0" {...box}>
        <button
          type="button"
          {...press}
          title={small ? label : undefined}
          className={cn("group relative z-[1] flex items-center whitespace-nowrap rounded-md py-1.5 text-xs", focus, tight ? "gap-1 px-2" : "gap-1.5 px-2.5", active ? "font-semibold text-sidebar-strong" : "text-sidebar-fg hover:text-sidebar-strong", look)}
        >
          <span className="relative">
            <Icon className={cn("size-4 shrink-0", iconTone)} />
            {small && !!badge && <CountBadge n={badge} mini />}
          </span>
          {!small && <span className="max-w-[150px] truncate" dir="auto">{label}</span>}
          {!small && !!badge && <CountBadge n={badge} />}
          {extras}
        </button>
      </div>
    );
  }

  return (
    <div className="relative" {...box}>
      <button
        type="button"
        {...press}
        title={mini ? label : undefined}
        className={cn("group relative z-[1] flex w-full items-center gap-3 rounded-md py-2 text-sm", focus, mini ? "justify-center px-0" : "px-3", active ? "font-semibold text-sidebar-strong" : "text-sidebar-fg hover:bg-sidebar-2/50 hover:text-sidebar-strong", look)}
      >
        {!mini && (
          <>
            <span aria-hidden className={cn("size-[11px] shrink-0 rounded-full border-[1.5px] transition-[background-color,border-color,transform] duration-300", active && "scale-110",
              active ? "border-accent-on-dark bg-accent-on-dark" : pin ? "border-sidebar-muted" : "border-sidebar-muted/70 group-hover:border-sidebar-fg")} />
            <span className="u-nav-label min-w-0 flex-1 truncate text-start" dir="auto">{label}</span>
            {!!badge && <CountBadge n={badge} />}
          </>
        )}
        <span className="relative">
          <Icon className={cn("shrink-0", mini ? "size-[18px]" : "size-4", iconTone)} />
          {mini && !!badge && <CountBadge n={badge} mini />}
        </span>
        {extras}
      </button>
    </div>
  );
}

/* ───────────── Items model shared by all bars ───────────── */
export function useItems(includeHidden: boolean) {
  const t = useT();
  const groups = useNavGroups(includeHidden);
  const hidden = usePrefs((s) => s.nav.hidden);
  const badges = useBadges();
  const go = useRouter((s) => s.go);
  const lastDoc = usePrefs((s) => s.lastDocId);
  const pinLast = usePrefs((s) => s.nav.pinLast);
  const docs = useData((s) => s.docs);
  const pinned = pinLast && lastDoc ? docs.find((d) => d.id === lastDoc && !d.deletedAt) : undefined;
  return {
    groups: groups.map((g) => ({
      ...g,
      title: t(g.title),
      items: g.pages.map((p) => ({
        id: p,
        label: t(PAGE_LABEL(p)),
        Icon: PAGE_ICON[p],
        badge: badges[p],
        onClick: () => go({ page: p }),
        hideable: !UNHIDEABLE.includes(p),
        hidden: hidden.includes(p),
      })),
    })),
    pinned: pinned
      ? { id: "pinned", label: pinned.subject || pinned.number || t("nav.pinned"), Icon: Pin, pin: true, onClick: () => go({ page: "doc", id: pinned.id }) }
      : null,
  };
}

/** One-time hint: long-press to arrange. */
export function ArrangeHint() {
  const t = useT();
  const seen = usePrefs((s) => s.nav.hintSeen);
  const dock = usePrefs((s) => s.nav.position === "bottom");
  const setNav = usePrefs((s) => s.setNav);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (seen) return;
    const h = window.setTimeout(() => setShow(true), 2500);
    return () => window.clearTimeout(h);
  }, [seen]);
  if (seen || !show) return null;
  return (
    <div className={cn("no-print pointer-events-none fixed inset-x-0 z-[930] flex justify-center", dock ? "bottom-28" : "bottom-6")}>
      <div className="u-rise pointer-events-auto flex items-center gap-3 rounded-2xl border border-border bg-surface/95 px-4 py-3 text-sm shadow-2xl backdrop-blur">
        <span className="flex size-8 items-center justify-center rounded-full bg-accent-soft text-accent-strong"><Hand className="size-4" /></span>
        <span>{t("nav.arrangeHint")}</span>
        <button type="button" onClick={() => setNav({ hintSeen: true })} className="u-press rounded-lg bg-accent px-3 py-1 text-xs font-semibold text-accent-fg">{t("nav.gotIt")}</button>
      </div>
    </div>
  );
}

export function DoneButton() {
  const t = useT();
  const arrange = useOverlay((s) => s.arrange);
  const set = useOverlay((s) => s.set);
  if (!arrange) return null;
  return (
    <button type="button" onClick={() => set({ arrange: false })} className="u-pop u-press flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-fg shadow-lg">
      <Check className="size-3.5" />
      {t("nav.done")}
    </button>
  );
}

export function useArrangeExit(ref: React.RefObject<HTMLElement | null>) {
  const arrange = useOverlay((s) => s.arrange);
  const set = useOverlay((s) => s.set);
  useEffect(() => {
    if (!arrange) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && set({ arrange: false });
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) set({ arrange: false }); };
    window.addEventListener("keydown", key);
    document.addEventListener("pointerdown", down, true);
    return () => { window.removeEventListener("keydown", key); document.removeEventListener("pointerdown", down, true); };
  }, [arrange, set, ref]);
  return arrange;
}

/* ───────────── Gliding active pill ───────────── */
function useGlide() {
  const [glide, setGlide] = useState(false);
  useEffect(() => {
    let tm = 0;
    document.fonts.ready.then(() => { tm = window.setTimeout(() => setGlide(true), 120); });
    return () => window.clearTimeout(tm);
  }, []);
  return glide;
}

/** Sum offsetLeft/offsetTop up to the container: CSS pixels, immune to zoom and display scaling. */
function offsetWithin(el: HTMLElement, container: HTMLElement) {
  let x = 0, y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== container) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
    if (n && !container.contains(n)) break;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

/** The highlight stretches toward where it is heading while it glides there, then settles like a drop of ink. */
function jelly(el: HTMLElement | null, dir: "up" | "down" | "left" | "right") {
  if (!el || prefersReducedMotion()) return;
  const vertical = dir === "up" || dir === "down";
  const transformOrigin = { up: "50% 100%", down: "50% 0%", left: "100% 50%", right: "0% 50%" }[dir];
  const at = (k: number, offset?: number) => ({ transform: vertical ? `scaleY(${k})` : `scaleX(${k})`, transformOrigin, offset });
  el.animate([at(1, 0), at(1.28, 0.35), at(0.94, 0.75), at(1, 1)], { duration: 420, easing: "ease-out" });
}

function useJelly(box: { x: number; y: number } | null, glide: boolean, axis: "x" | "y") {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef<number | null>(null);
  const at = box ? box[axis] : null;
  useLayoutEffect(() => {
    const p = prev.current;
    prev.current = at;
    if (!glide || p === null || at === null || Math.abs(at - p) <= 4) return;
    jelly(ref.current, axis === "x" ? (at > p ? "right" : "left") : at > p ? "down" : "up");
  }, [at, glide, axis]);
  return ref;
}

function usePill(container: React.RefObject<HTMLElement | null>, activeKey: string, deps: unknown[]) {
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const measure = useCallback(() => {
    const c = container.current;
    const el = c?.querySelector<HTMLElement>(`[data-nav="${activeKey}"]`);
    setBox(c && el ? offsetWithin(el, c) : null);
  }, [container, activeKey]);
  useLayoutEffect(measure, [measure, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const c = container.current;
    if (!c) return;
    const ro = new ResizeObserver(measure);
    ro.observe(c);
    c.querySelectorAll("[data-nav]").forEach((n) => ro.observe(n));
    document.fonts.ready.then(measure);
    return () => ro.disconnect();
  }, [container, measure, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
  return box;
}

function ToolButton({ title, onClick, children, className }: { title: string; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button type="button" title={title} aria-label={title} onClick={onClick} className={cn("u-press flex size-8 shrink-0 items-center justify-center rounded-md text-sidebar-muted hover:bg-sidebar-2 hover:text-sidebar-strong [&_svg]:size-4", className)}>
      {children}
    </button>
  );
}

function UpdateButton({ className }: { className?: string }) {
  const t = useT();
  const avail = useUpdates((s) => s.available);
  const go = useRouter((s) => s.go);
  if (!avail) return null;
  return (
    <ToolButton title={`${t("nav.updateAvailable")} (${avail})`} onClick={() => go({ page: "updates" })} className={cn("text-accent-on-dark", className)}>
      <ArrowDownCircle className="u-pop" />
    </ToolButton>
  );
}

/* ───────────── Top bar (default) ───────────── */
export function TopBar({ auto }: { auto?: boolean }) {
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const arrange = useArrangeExit(ref);
  const setOverlay = useOverlay((s) => s.set);
  const { groups, pinned } = useItems(arrange);
  const active = useActiveKey();
  const lang = usePrefs((s) => s.lang);
  const order = JSON.stringify(groups.map((g) => g.items.map((i) => i.id)));
  // Icons and labels always; when they don't fit the bar tightens step by step, and only a really small
  // window folds idle items to icons (with tooltips):
  // 0 normal · 1 tighter spacing · 2 the system group (settings, updates, trash) as icons ·
  // 3 the setup group as icons too (the archive pages keep their labels) · 4 every idle item as icons.
  const [level, setLevel] = useState(0);
  const widths = useRef<number[]>([]);
  useLayoutEffect(() => {
    const n = navRef.current;
    if (!n) return;
    const check = () => {
      if (n.scrollWidth > n.clientWidth + 1 && level < 4) {
        widths.current[level] = n.scrollWidth;
        setLevel(level + 1);
      } else if (level > 0 && n.clientWidth >= (widths.current[level - 1] ?? Infinity) + 8) setLevel(level - 1);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(n);
    return () => ro.disconnect();
  }, [level, order, lang, !!pinned]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setLevel(0); widths.current = []; }, [order, lang]);
  const tight = level >= 1;
  const compact = level >= 4;
  const box = usePill(navRef, active, [order, lang, !!pinned, arrange, level]);
  const glide = useGlide();
  const pill = useJelly(box, glide, "x");
  useFlip(navRef, order);

  return (
    <header
      ref={ref}
      data-tauri-drag-region
      className={cn("chrome no-print relative z-30 flex h-14 w-full shrink-0 select-none items-center bg-sidebar text-sidebar-fg", tight ? "gap-2" : "gap-3", !hasWindowButtons ? "px-4" : lang === "ar" ? "ps-0 pe-4" : "ps-4 pe-0")}
      style={{ viewTransitionName: auto ? undefined : "nav-top" }}
    >
      {/* Window buttons always sit on the right edge, as in Windows. */}
      {hasWindowButtons && lang === "ar" && <><WindowButtons /><span className="h-6 w-px shrink-0 bg-white/10" /></>}
      <div data-tauri-drag-region className="flex shrink-0 items-center gap-2">
        <BrandMark className="pointer-events-none size-6" />
        <div data-tauri-drag-region className="flex flex-col leading-none">
          <span data-tauri-drag-region className="font-display text-lg font-semibold leading-tight text-sidebar-strong">UniArchive</span>
          <span data-tauri-drag-region className="tabular text-2xs leading-none text-sidebar-muted" dir="ltr" style={{ textAlign: "start" }}>v{APP_VERSION}</span>
        </div>
      </div>
      <nav ref={navRef} data-tauri-drag-region className="no-scrollbar relative flex h-full min-w-0 flex-1 items-center overflow-x-auto">
        {box && (
          <span
            aria-hidden
            ref={pill}
            className="pointer-events-none absolute inset-y-3 rounded-md bg-sidebar-2"
            style={{ left: box.x, width: box.w, transition: glide ? "left 320ms var(--ease-out), width 320ms var(--ease-out)" : "none" }}
          >
            <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-full bg-accent-on-dark" />
          </span>
        )}
        {groups.map((g, gi) => (
          <div key={g.id} data-tauri-drag-region className="flex shrink-0 items-center gap-0.5">
            {gi > 0 && <span className={cn("h-5 w-px shrink-0 bg-white/10", tight ? "mx-1" : "mx-1.5")} />}
            {g.items.map((it, i) => (
              <NavItem key={it.id} {...it} index={i} variant="top" group={g.id} active={active === it.id} tight={tight} compact={!arrange && (compact || (level >= 2 && g.id === "system") || (level >= 3 && g.id === "setup"))} />
            ))}
            {g.id === "archive" && pinned && !arrange && <NavItem {...pinned} variant="top" active={active === "pinned"} tight={tight} compact={level >= 2} />}
          </div>
        ))}
        <span data-tauri-drag-region className="h-full min-w-4 flex-1" />
      </nav>
      <DoneButton />
      <UpdateButton />
      <ToolButton title={`${t("common.search")} (Ctrl K)`} onClick={() => setOverlay({ palette: true })}>
        <Search />
      </ToolButton>
      <ToolButton title={resolvedTheme() === "dark" ? t("nav.themeLight") : t("nav.themeDark")} onClick={toggleTheme}>
        <ThemeIcon />
      </ToolButton>
      {hasWindowButtons && lang !== "ar" && <><span className="h-6 w-px shrink-0 bg-white/10" /><WindowButtons /></>}
    </header>
  );
}

/* ───────────── Side bar (start / end) ───────────── */
export function SideBar({ side, auto }: { side: "start" | "end"; auto?: boolean }) {
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const arrange = useArrangeExit(ref);
  const setOverlay = useOverlay((s) => s.set);
  const nav = usePrefs((s) => s.nav);
  const setNav = usePrefs((s) => s.setNav);
  const lang = usePrefs((s) => s.lang);
  const mini = nav.size === "mini";
  const width = mini ? 68 : nav.width;
  const { groups, pinned } = useItems(arrange);
  const active = useActiveKey();
  const order = JSON.stringify(groups.map((g) => g.items.map((i) => i.id)));
  const box = usePill(navRef, active, [order, lang, mini, !!pinned, arrange, width]);
  const glide = useGlide();
  const pill = useJelly(box, glide, "y");
  useFlip(navRef, order);

  const onResize = (e: React.PointerEvent) => {
    e.preventDefault();
    const el = ref.current!;
    const rect = el.getBoundingClientRect();
    const z = usePrefs.getState().zoom / 100;
    const atLeft = rect.left < window.innerWidth / 2;
    const move = (ev: PointerEvent) => {
      const w = (atLeft ? ev.clientX - rect.left : rect.right - ev.clientX) / z;
      const cur = usePrefs.getState().nav;
      if (w < 150) { if (cur.size !== "mini") setNav({ size: "mini" }); }
      else setNav({ size: cur.size === "mini" ? "full" : cur.size, width: Math.round(Math.max(200, Math.min(340, w))) });
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); document.body.style.cursor = ""; };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    document.body.style.cursor = "col-resize";
  };

  return (
    <aside
      ref={ref}
      className={cn("chrome no-print relative z-30 flex h-full shrink-0 select-none flex-col bg-sidebar text-sidebar-fg transition-[width] duration-300 ease-out")}
      style={{ width, viewTransitionName: auto ? undefined : side === "start" ? (lang === "ar" ? "nav-right" : "nav-left") : lang === "ar" ? "nav-left" : "nav-right" }}
    >
      <div className={cn("flex shrink-0 items-center gap-3 pb-5 pt-6", mini ? "justify-center px-2" : "px-5")}>
        {mini ? <span title="UniArchive"><BrandMark className="size-7" /></span> : (
          <>
            <BrandMark className="size-8 shrink-0" />
            <div className="u-nav-label min-w-0 leading-tight">
              <div className="font-display text-xl font-semibold tracking-tight text-sidebar-strong">UniArchive</div>
              <div className="truncate text-xs text-sidebar-muted">{t("app.tagline")}</div>
            </div>
          </>
        )}
      </div>
      <button
        type="button"
        title={mini ? t("common.search") : undefined}
        aria-label={t("common.search")}
        onClick={() => setOverlay({ palette: true })}
        className={cn("u-press mb-1 flex shrink-0 items-center gap-2.5 rounded-md border border-white/[0.07] bg-sidebar-2/60 py-2 text-xs text-sidebar-muted hover:border-white/15 hover:text-sidebar-fg", mini ? "mx-2 justify-center px-0" : "mx-3 px-3")}
      >
        <Search className="size-3.5 shrink-0" />
        {!mini && (
          <>
            <span className="u-nav-label flex-1 text-start">{t("nav.search")}</span>
            <span dir="ltr" className="rounded border border-white/10 px-1.5 text-2xs">Ctrl K</span>
          </>
        )}
      </button>
      <div ref={navRef} className={cn("relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-4", mini ? "px-2" : "px-3")}>
        {box && (
          <span
            aria-hidden
            ref={pill}
            className="pointer-events-none absolute rounded-md bg-sidebar-2"
            style={{ top: box.y, height: box.h, insetInline: mini ? 8 : 12, transition: glide ? "top 320ms var(--ease-out), height 320ms var(--ease-out)" : "none" }}
          >
            <span className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-accent-on-dark" />
          </span>
        )}
        {groups.map((g, gi) => (
          <div key={g.id} className="mt-5 first-of-type:mt-1">
            {mini ? gi > 0 && <div className="mx-3 mb-3 border-t border-white/[0.07]" /> : <div className="u-nav-label px-3 pb-2 text-2xs font-semibold tracking-wide text-sidebar-muted">{g.title}</div>}
            <div className="flex flex-col gap-px">
              {g.items.map((it, i) => (
                <NavItem key={it.id} {...it} index={i} variant="side" mini={mini} group={g.id} active={active === it.id} />
              ))}
              {g.id === "archive" && pinned && !arrange && <NavItem {...pinned} variant="side" mini={mini} active={active === "pinned"} />}
            </div>
          </div>
        ))}
        {arrange && <div className="sticky bottom-0 mt-3 flex justify-center pb-1"><DoneButton /></div>}
      </div>
      <div className={cn("flex shrink-0 items-center border-t border-white/5 py-3 text-xs text-sidebar-muted", mini ? "flex-col gap-2 px-1" : "gap-0.5 px-4")}>
        {!mini && <span className="tabular me-auto text-2xs opacity-70" dir="ltr">UniArchive v{APP_VERSION}</span>}
        <UpdateButton />
        <ToolButton title={resolvedTheme() === "dark" ? t("nav.themeLight") : t("nav.themeDark")} onClick={toggleTheme}>
          <ThemeIcon />
        </ToolButton>
        {!auto && (
          <ToolButton title={t(mini ? "nav.expand" : "nav.collapse")} onClick={() => setNav({ size: mini ? "full" : "mini" })}>
            <ChevronsLeft className={cn("transition-transform duration-500", ((lang === "ar") === (side === "start")) !== mini && "rotate-180")} />
          </ToolButton>
        )}
        {mini && <span className="tabular text-2xs opacity-70" dir="ltr">v{APP_VERSION}</span>}
      </div>
      {!auto && (
        <div
          onPointerDown={onResize}
          onDoubleClick={() => setNav({ size: mini ? "full" : "mini" })}
          className={cn("group absolute inset-y-0 z-10 w-2 cursor-col-resize", side === "start" ? "-end-1" : "-start-1")}
        >
          <span className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-accent opacity-0 transition-opacity duration-200 group-hover:opacity-60" />
        </div>
      )}
    </aside>
  );
}

/* ───────────── Slim title bar (32 px) ───────────── */
export function TitleBar() {
  return (
    <div data-tauri-drag-region dir="ltr" className="chrome no-print relative z-50 flex h-8 shrink-0 select-none items-center bg-sidebar ps-3 text-sidebar-muted">
      <span data-tauri-drag-region className="pointer-events-none flex items-center gap-2 text-xs">
        <BrandMark className="size-4" />
        <b className="font-display text-xs font-semibold text-sidebar-strong">UniArchive</b>
        <span className="tabular opacity-70">v{APP_VERSION}</span>
      </span>
      <div data-tauri-drag-region className="h-full flex-1" />
      <WindowButtons />
    </div>
  );
}

export const allNavGroups = NAV_GROUPS;
export type { TKey };
