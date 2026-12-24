import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowDownCircle, Moon, Search, Sun } from "lucide-react";
import { cn } from "../../lib/cn";
import { useT } from "../../lib/i18n";
import { prefersReducedMotion, resolvedTheme, usePrefs, type PageId } from "../../lib/prefs";
import { useRouter } from "../../lib/router";
import { useOverlay } from "../../lib/ui";
import { useUpdates } from "../../lib/updates";
import { BrandMark } from "../BrandMark";
import { DoneButton, toggleTheme, useActiveKey, useArrangeExit, useItems, useNavItem, type NavEntry } from "./nav";
import { CountBadge, useFlip } from "./nav-model";

type Colours = [top: string, bottom: string];

/** Every page has its own colour, like an app: found by colour before the name is read. */
const TILE: Record<PageId | "theme" | "update", Colours> = {
  dashboard: ["#23835c", "#0f4a31"], profile: ["#6385c4", "#365694"], departments: ["#3ca39d", "#1c6a67"], categories: ["#7779cd", "#4648a0"],
  documents: ["#dd9c30", "#a5660e"], incoming: ["#34a673", "#176446"], outgoing: ["#4594db", "#1f63a8"], followup: ["#d9793f", "#9c4a17"], reports: ["#dc6a5f", "#a43830"],
  settings: ["#919ca6", "#57616b"], updates: ["#61a4b8", "#2e697e"], trash: ["#7b8791", "#434d56"], theme: ["#4a5661", "#1d242a"], update: ["#f0c869", "#c08a22"],
};
const PAPER: Colours = ["#ffffff", "#e3e9e4"]; // light tiles, with dark glyphs

const GAP = 8; // between two tiles at rest
const SEP = 17; // a separator with its room
const PAD = 7; // glass around the tiles
const PEAK = 0.55; // the tile under the pointer is this much larger
const REACH = 2.6; // …and its neighbours follow, this many tiles away

/** What is inside a slot: the tile with its glyph, and the name that floats above it. */
function Face({ label, colours, badge, ink = "#fff", children }: { label: string; colours: Colours; badge?: number; ink?: string; children: ReactNode }) {
  return (
    <>
      <span data-tile className="u-dock-tile" style={{ "--a": colours[0], "--b": colours[1], color: ink } as CSSProperties}>
        {children}
        {!!badge && <CountBadge n={badge} mini />}
      </span>
      <span className="u-dock-name" aria-hidden dir="auto">{label}</span>
    </>
  );
}

/** A tile hops when its page is opened. */
function hop(el: HTMLElement) {
  if (prefersReducedMotion()) return;
  el.querySelector<HTMLElement>("[data-tile]")?.animate(
    [
      { translate: "0 0", easing: "cubic-bezier(.2,.7,.4,1)" },
      { translate: "0 -16px", easing: "cubic-bezier(.6,0,.8,.4)", offset: 0.35 },
      { translate: "0 0", easing: "cubic-bezier(.2,.7,.4,1)", offset: 0.68 },
      { translate: "0 -5px", easing: "cubic-bezier(.6,0,.8,.4)", offset: 0.84 },
      { translate: "0 0" },
    ],
    { duration: 620 },
  );
}

function DockItem({ paper, ...item }: NavEntry & { active: boolean; group?: string; index?: number; paper?: boolean }) {
  const { id, label, Icon, active, badge } = item;
  const { box, press, extras, look, arrange } = useNavItem({ ...item, ringClass: "ring-surface" });
  return (
    <button
      type="button"
      data-slot
      {...box}
      {...press}
      aria-label={badge ? `${label} (${badge})` : label}
      onClick={(e) => { if (!active && !arrange) hop(e.currentTarget); press.onClick(e); }}
      className={cn("u-dock-slot", look)}
    >
      <Face label={label} colours={paper ? PAPER : TILE[id as PageId]} badge={badge} ink={paper ? "#8a5a0c" : undefined}>
        {id === "dashboard" ? <BrandMark /> : <Icon />}
      </Face>
      <span aria-hidden className={cn("u-dock-dot", active && "opacity-100")} />
      {extras}
    </button>
  );
}

const Separator = () => <span data-slot aria-hidden className="u-dock-sep" style={{ width: SEP }} />;

/**
 * The navigation as a macOS dock: a pane of glass with one app tile per page. Tiles grow out of the dock under the
 * pointer and push their neighbours aside, the glass widens with them, the page's name floats above, a tile hops when
 * it is opened and the open page has a dot under it. The same dock as UniOMR's (app/src/components/shell/Dock.tsx).
 *
 * The movement runs outside React. Nothing is laid out again: tiles and slots only get transforms, and the glass is
 * one absolutely placed element. The spot under the pointer never moves, so the tile aimed at stays there.
 */
export function Dock() {
  const t = useT();
  const screen = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLElement>(null);
  const glass = useRef<HTMLSpanElement>(null);
  const arrange = useArrangeExit(screen);
  const setOverlay = useOverlay((s) => s.set);
  const small = usePrefs((s) => s.nav.size === "mini");
  usePrefs((s) => s.theme);
  const dark = resolvedTheme() === "dark";
  const go = useRouter((s) => s.go);
  const update = useUpdates((s) => s.available);
  const active = useActiveKey();
  const { groups: all, pinned } = useItems(arrange);
  const groups = all.filter((g) => g.items.length);
  useFlip(dock, JSON.stringify(groups.map((g) => g.items.map((i) => i.id))));

  // Tile size: the user's choice, smaller when the window can't hold them all.
  const tiles = groups.reduce((n, g) => n + g.items.length, 0) + (pinned && !arrange ? 1 : 0) + (update ? 1 : 0) + 2;
  const [room, setRoom] = useState(1440);
  useLayoutEffect(() => {
    const el = screen.current;
    if (!el) return;
    const read = () => setRoom(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const size = Math.max(26, Math.min(small ? 38 : 50, Math.floor((room - 40 - 2 * PAD - groups.length * SEP) / tiles) - GAP));

  // ------------------------------------------------------------ magnification
  const slots = useRef<{ el: HTMLElement; tile: HTMLElement | null; left: number; w: number; k: number }[]>([]);
  const pointer = useRef<number | null>(null); // null: the pointer is elsewhere
  const anchor = useRef(0); // where it last was (the tiles settle around it)
  const frame = useRef(0);
  const clock = useRef(0);
  const measure = () => {
    if (!dock.current || slots.current.some((s) => s.k !== 1)) return; // only at rest
    slots.current = [...dock.current.querySelectorAll<HTMLElement>("[data-slot]")]
      .map((el) => {
        const r = el.getBoundingClientRect(); // screen pixels, like the pointer
        return { el, tile: el.querySelector<HTMLElement>("[data-tile]"), left: r.left, w: r.width, k: 1 };
      })
      .sort((a, b) => a.left - b.left);
  };
  const paint = (now: number) => {
    const ease = 1 - Math.exp(-Math.min(40, now - clock.current || 16) / 58); // the same speed at 60 and 144 Hz
    clock.current = now;
    const x = pointer.current;
    const list = slots.current;
    let moving = false, total = 0, before = 0;
    for (const s of list) {
      const far = x === null || arrange || !s.tile ? 1 : Math.abs(x - s.left - s.w / 2) / (s.w * REACH);
      const goal = far >= 1 ? 1 : 1 + (PEAK * (Math.cos(far * Math.PI) + 1)) / 2;
      s.k += (goal - s.k) * ease;
      if (Math.abs(goal - s.k) < 0.002) s.k = goal;
      else moving = true;
      const grown = size * (s.k - 1);
      total += grown;
      before += grown * Math.max(0, Math.min(1, (anchor.current - s.left) / s.w)); // growth to the left of the pointer
    }
    let sum = 0;
    for (const s of list) {
      const grown = size * (s.k - 1);
      const shift = sum + grown / 2 - before;
      sum += grown;
      s.el.style.translate = total < 0.05 ? "" : `${shift.toFixed(2)}px 0`;
      if (!s.tile) continue;
      s.tile.style.transform = s.k === 1 ? "" : `scale(${s.k.toFixed(4)})`;
      s.el.style.setProperty("--k", s.k.toFixed(3));
    }
    if (glass.current) {
      glass.current.style.left = `${(-before).toFixed(2)}px`;
      glass.current.style.right = `${(before - total).toFixed(2)}px`;
    }
    frame.current = moving ? requestAnimationFrame(paint) : 0;
  };
  const start = () => { clock.current = performance.now(); frame.current = requestAnimationFrame(paint); };
  const follow = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || prefersReducedMotion() || arrange) return;
    if (!frame.current) measure();
    pointer.current = anchor.current = e.clientX;
    if (!frame.current) start();
  };
  const settle = () => {
    pointer.current = null;
    if (!frame.current && slots.current.some((s) => s.k !== 1)) start();
  };
  // Tiles came, went or changed places (the pinned document, arranging, another size): start again from their new places.
  const row = `${size}|${arrange}|${pinned?.id}|${update}|${groups.map((g) => g.items.map((i) => i.id).join()).join("|")}`;
  useLayoutEffect(() => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    for (const s of slots.current) {
      s.el.style.translate = "";
      s.el.style.removeProperty("--k");
      if (s.tile) s.tile.style.transform = "";
    }
    slots.current = [];
    if (glass.current) glass.current.style.left = glass.current.style.right = "";
    if (arrange || pointer.current === null) return;
    measure();
    start();
  }, [row]); // eslint-disable-line react-hooks/exhaustive-deps
  // Another window width moves every tile: measure again when the pointer comes back.
  useLayoutEffect(() => { if (!frame.current && pointer.current === null) slots.current = []; }, [room]);
  useEffect(() => () => { cancelAnimationFrame(frame.current); frame.current = 0; }, []);

  const search = `${t("common.search")} (Ctrl K)`;
  const theme = dark ? t("nav.themeLight") : t("nav.themeDark");
  return (
    <div ref={screen} className="no-print pointer-events-none fixed inset-x-0 bottom-2 z-40 flex flex-col items-center gap-2">
      {arrange && <div className="pointer-events-auto"><DoneButton /></div>}
      <nav
        ref={dock}
        onPointerEnter={follow}
        onPointerMove={follow}
        onPointerLeave={settle}
        data-editing={arrange || undefined}
        style={{ "--s": `${size}px`, "--gap": `${GAP}px`, padding: PAD, paddingBottom: PAD + 5 } as CSSProperties}
        className="u-dock chrome pointer-events-auto relative flex items-end"
      >
        <span ref={glass} aria-hidden className="u-dock-glass" />
        {groups.map((g, gi) => (
          <div key={g.id} className="flex items-end">
            {gi > 0 && <Separator />}
            {g.items.map((it, i) => <DockItem key={it.id} {...it} group={g.id} index={i} active={active === it.id} />)}
            {g.id === "archive" && pinned && !arrange && <DockItem {...pinned} active={active === "pinned"} paper />}
          </div>
        ))}
        <Separator />
        {update && (
          <button type="button" data-slot aria-label={t("nav.updateAvailable")} onClick={() => go({ page: "updates" })} className="u-dock-slot">
            <Face label={`${t("nav.updateAvailable")} (${update})`} colours={TILE.update}><ArrowDownCircle /></Face>
          </button>
        )}
        <button type="button" data-slot aria-label={search} onClick={() => setOverlay({ palette: true })} className="u-dock-slot">
          <Face label={search} colours={PAPER} ink="#2f3f37"><Search /></Face>
        </button>
        <button type="button" data-slot aria-label={theme} onClick={toggleTheme} className="u-dock-slot">
          <Face label={theme} colours={TILE.theme}><span key={dark ? "d" : "l"} className="u-pop flex text-gold">{dark ? <Sun /> : <Moon />}</span></Face>
        </button>
      </nav>
    </div>
  );
}
