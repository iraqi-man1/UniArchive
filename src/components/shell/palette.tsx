import { useEffect, useMemo, useRef, useState } from "react";
import { CornerDownLeft, FilePlus2, FileText, Keyboard, Moon, Search, Sparkles, Maximize2 } from "lucide-react";
import { cn, normalize } from "../../lib/cn";
import { matchesFields, searchKey, snippet } from "../../lib/ocr";
import { fmtDate, useT } from "../../lib/i18n";
import { NAV_GROUPS, resolvedTheme, usePrefs } from "../../lib/prefs";
import { navigate, useRouter } from "../../lib/router";
import { useData } from "../../lib/store";
import { useOverlay } from "../../lib/ui";
import { createDemo } from "../../lib/demo";
import { Dialog } from "../ui/dialog";
import { PAGE_ICON, PAGE_LABEL } from "./nav-model";

interface Row { key: string; group: "pages" | "docs" | "actions"; label: string; hint?: string; icon: React.ReactNode; run: () => void }

export function CommandPalette() {
  const open = useOverlay((s) => s.palette);
  const set = useOverlay((s) => s.set);
  const t = useT();
  const lang = usePrefs((s) => s.lang);
  const docs = useData((s) => s.docs);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) { setQ(""); setActive(0); } }, [open]);
  const close = () => set({ palette: false });

  const rows = useMemo<Row[]>(() => {
    const n = normalize(q);
    const match = (s: string) => !n || normalize(s).includes(n);
    const pages: Row[] = NAV_GROUPS.flatMap((g) => g.pages).map((p) => {
      const I = PAGE_ICON[p];
      return { key: `p:${p}`, group: "pages" as const, label: t(PAGE_LABEL(p)), icon: <I />, run: () => navigate({ page: p }) };
    }).filter((r) => match(r.label));
    const actions: Row[] = [
      { key: "a:new", group: "actions" as const, label: t("page.newDoc"), hint: "Ctrl N", icon: <FilePlus2 />, run: () => navigate({ page: "newDoc" }) },
      { key: "a:theme", group: "actions" as const, label: resolvedTheme() === "dark" ? t("nav.themeLight") : t("nav.themeDark"), icon: <Moon />, run: () => usePrefs.getState().set("theme", resolvedTheme() === "dark" ? "light" : "dark") },
      { key: "a:focus", group: "actions" as const, label: t("sc.focus"), hint: "F11", icon: <Maximize2 />, run: () => useRouter.getState().setFocus(true) },
      { key: "a:keys", group: "actions" as const, label: t("sc.title"), hint: "?", icon: <Keyboard />, run: () => set({ shortcuts: true }) },
      { key: "a:demo", group: "actions" as const, label: t("dash.tryExample"), icon: <Sparkles />, run: () => createDemo() },
    ].filter((r) => match(r.label));
    const docRows: Row[] = (n
      ? docs.filter((d) => !d.deletedAt && searchKey(d, normalize).includes(n))
      : [...docs].filter((d) => !d.deletedAt).sort((a, b) => b.updatedAt - a.updatedAt)
    )
      .slice(0, 8)
      .map((d) => ({
        key: `d:${d.id}`,
        group: "docs" as const,
        label: d.subject || t("doc.untitled"),
        hint: (() => { const h = n && !matchesFields(d, n, normalize) ? snippet(d, n, normalize, 40) : null; return h ? `${h.before}${h.match}${h.after}` : `${d.number} · ${fmtDate(d.date, lang)}`; })(),
        icon: <FileText />,
        run: () => navigate({ page: "doc", id: d.id }),
      }));
    return [...pages, ...docRows, ...actions];
  }, [q, docs, t, lang, set]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const runRow = (r: Row) => { close(); r.run(); };
  let lastGroup = "";

  return (
    <Dialog open={open} onClose={close} title={t("common.search")} bare className="mt-[12vh] w-[min(640px,calc(100vw-2rem))] self-start overflow-hidden">
      <div className="flex items-center gap-3 border-b border-border px-4">
        <Search className="size-4.5 shrink-0 text-muted" />
        <input
          autoFocus
          dir="auto"
          value={q}
          onChange={(e) => { setQ(e.target.value); setActive(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(rows.length - 1, a + 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
            if (e.key === "Enter" && rows[active]) { e.preventDefault(); runRow(rows[active]); }
          }}
          placeholder={t("palette.placeholder")}
          className="h-13 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
        />
        <kbd>Esc</kbd>
      </div>
      <div ref={listRef} role="listbox" className="max-h-[52vh] overflow-y-auto p-2">
        {rows.length === 0 && <div className="px-3 py-8 text-center text-sm text-muted">{t("common.noResults")}</div>}
        {rows.map((r, i) => {
          const head = r.group !== lastGroup ? t(`palette.${r.group}` as const) : null;
          lastGroup = r.group;
          return (
            <div key={r.key} className="u-fade" style={{ animationDelay: `${Math.min(i, 10) * 18}ms` }}>
              {head && <div className="px-3 pb-1 pt-2.5 text-2xs font-semibold tracking-wide text-muted">{head}</div>}
              <button
                type="button"
                role="option"
                aria-selected={i === active}
                data-i={i}
                onPointerMove={() => setActive(i)}
                onClick={() => runRow(r)}
                className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm transition-colors", i === active ? "bg-accent-soft text-accent-strong" : "text-fg")}
              >
                <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-md border [&_svg]:size-4", i === active ? "border-accent/30 bg-surface" : "border-border bg-surface-2 text-muted")}>{r.icon}</span>
                <span className="min-w-0 flex-1 truncate" dir="auto">{r.label}</span>
                {r.hint && <span className="tabular shrink-0 text-xs text-muted" dir="auto">{r.hint}</span>}
                {i === active && <CornerDownLeft className="size-3.5 shrink-0 opacity-70" />}
              </button>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4 border-t border-border bg-surface-2/60 px-4 py-2 text-xs text-muted">
        <span>{t("palette.hint")}</span>
        <span className="ms-auto" dir="ltr">Ctrl K</span>
      </div>
    </Dialog>
  );
}

export function ShortcutsPanel() {
  const open = useOverlay((s) => s.shortcuts);
  const set = useOverlay((s) => s.set);
  const t = useT();
  let n = 0;
  const groups: { title: string; rows: [string[], string][] }[] = [
    { title: t("sc.general"), rows: [[["Ctrl", "K"], t("sc.search")], [["?"], t("sc.panel")], [["F11"], t("sc.focus")], [["Esc"], t("sc.close")], [["Ctrl", "+"], t("sc.zoom")], [["Ctrl", "0"], t("common.reset")]] },
    { title: t("sc.nav"), rows: [[["Alt", "←"], t("sc.back")], [["Enter"], t("sc.next")], [["↑", "↓"], t("sc.rows")], [["Enter"], t("sc.openRow")]] },
    { title: t("sc.editing"), rows: [[["Ctrl", "N"], t("sc.newDoc")], [["Ctrl", "S"], t("sc.save")], [["Ctrl", "Z"], t("sc.undo")], [["Ctrl", "Y"], t("common.redo")], [["S"], t("sc.star")]] },
    { title: "✋", rows: [[["⇆"], t("sc.swipe")], [["⏱"], t("sc.longPress")], [["🖱"], t("sc.rightClick")]] },
  ];
  return (
    <Dialog open={open} onClose={() => set({ shortcuts: false })} title={<span className="flex items-center gap-2"><Keyboard className="size-5 text-accent" />{t("sc.title")}</span>} className="w-[min(94vw,880px)]">
      <div className="grid gap-6 md:grid-cols-2">
        {groups.map((g) => (
          <div key={g.title}>
            <div className="mb-2 text-xs font-semibold tracking-wide text-muted">{g.title}</div>
            <ul className="flex flex-col gap-1.5">
              {g.rows.map(([keys, label], i) => (
                <li key={i} className="u-fade flex items-center justify-between gap-3 text-sm" style={{ animationDelay: `${Math.min(n++, 24) * 22}ms` }}>
                  <span>{label}</span>
                  <span className="flex shrink-0 gap-1" dir="ltr">{keys.map((k) => <kbd key={k}>{k}</kbd>)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Dialog>
  );
}
