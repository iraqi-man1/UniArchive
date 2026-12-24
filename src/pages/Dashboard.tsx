import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Building2, FilePlus2, FolderInput, HardDrive, Send, Sparkles } from "lucide-react";
import { cn, daysBetween, formatBytes, todayISO } from "../lib/cn";
import { fmtDate, fmtNum, useT } from "../lib/i18n";
import { pickFiles } from "../lib/native";
import { usePrefs } from "../lib/prefs";
import { navigate } from "../lib/router";
import { liveDocs, needsFollowup, useData } from "../lib/store";
import { DOC_KINDS } from "../lib/types";
import { importFiles } from "../lib/io";
import { createDemo } from "../lib/demo";
import { Button } from "../components/ui/button";
import { Card, CardBody, CardHeader, Page, PageHeader, StatBar, StatCell } from "../components/ui/card";
import { ArchiveArt } from "../components/ui/empty";
import { PageSkeleton } from "../components/ui/skeleton";
import { DueLabel, StatusBadge } from "./common";

export function MonthBars({ data, height = 180 }: { data: { label: string; a: number; b: number }[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.a + d.b));
  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {data.map((d, i) => (
        <div key={i} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5" title={`${d.label}: ${d.a} / ${d.b}`}>
          <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-end gap-1.5">
            <span className="tabular text-2xs text-muted opacity-0 transition-opacity group-hover:opacity-100">{d.a + d.b}</span>
            <div className="u-grow-y flex w-full max-w-9 shrink flex-col-reverse overflow-hidden rounded-t-[4px]" style={{ height: `${((d.a + d.b) / max) * 100}%`, animationDelay: `${i * 30}ms` }}>
              <div className="bg-accent" style={{ height: `${(d.a / Math.max(1, d.a + d.b)) * 100}%` }} />
              <div className="flex-1 bg-accent/40" />
            </div>
          </div>
          <span className="w-full shrink-0 truncate text-center text-2xs text-muted">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function HBars({ rows }: { rows: { label: string; value: number; color?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="flex flex-col gap-2.5">
      {rows.map((r, i) => (
        <div key={r.label} className="grid grid-cols-[minmax(0,9rem)_1fr_2.5rem] items-center gap-3 text-xs">
          <span className="truncate text-muted" dir="auto">{r.label}</span>
          <div className="h-2.5 overflow-hidden rounded-full bg-surface-2">
            <div className="u-grow-x h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: r.color ?? "var(--accent)", animationDelay: `${i * 40}ms` }} />
          </div>
          <span className="tabular text-end font-semibold">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

export function useLast12(lang: "ar" | "en", docs: ReturnType<typeof liveDocs>) {
  return useMemo(() => {
    const now = new Date();
    const f = new Intl.DateTimeFormat(lang === "ar" ? "ar-IQ-u-nu-latn" : "en-GB", { month: "short" });
    return Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const m = docs.filter((x) => x.date.startsWith(key));
      return { label: f.format(d), a: m.filter((x) => x.kind === "incoming").length, b: m.filter((x) => x.kind !== "incoming").length };
    });
  }, [docs, lang]);
}

export function Dashboard() {
  const t = useT();
  const lang = usePrefs((s) => s.lang);
  const dock = usePrefs((s) => s.nav.position === "bottom");
  const { docs: all, ready, profile } = useData();
  const docs = useMemo(() => liveDocs(all), [all]);
  const month = todayISO().slice(0, 7);
  const follow = docs.filter(needsFollowup);
  const months = useLast12(lang, docs);
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;
  const [bytes, setBytes] = useState(0);
  useEffect(() => setBytes(all.reduce((s, d) => s + d.attachments.reduce((a, b) => a + b.size, 0), 0)), [all]);

  const recent = [...docs].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 7);
  const due = follow.filter((d) => d.dueDate).sort((a, b) => a.dueDate!.localeCompare(b.dueDate!)).slice(0, 6);

  if (!ready)
    return (
      <Page>
        <PageSkeleton />
      </Page>
    );

  return (
    <Page dockPad={dock}>
      <PageHeader
        title={profile.name || t("page.dashboard")}
        subtitle={profile.name ? t("sub.dashboard") : t("app.tagline")}
        actions={
          <>
            <Button onClick={() => navigate({ page: "newDoc", kind: "outgoing" })}><Send />{t("dash.newOutgoing")}</Button>
            <Button variant="primary" onClick={() => navigate({ page: "newDoc", kind: "incoming" })}><FilePlus2 />{t("dash.newIncoming")}</Button>
          </>
        }
      />

      {docs.length === 0 && (
        <Card className="u-page mb-6 overflow-hidden">
          <div className="flex flex-col items-center gap-6 p-8 sm:flex-row">
            <ArchiveArt className="mx-0 shrink-0" />
            <div className="flex-1 text-center sm:text-start">
              <h2 className="font-display text-xl font-semibold">{t("dash.welcome")}</h2>
              <p className="mt-1 max-w-xl text-sm text-muted">{t("dash.welcomeBody")}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                <Button variant="primary" className="u-pulse" onClick={() => createDemo()}><Sparkles />{t("dash.tryExample")}</Button>
                <Button onClick={() => navigate({ page: "profile" })}><Building2 />{t("dash.setupProfile")}</Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      <StatBar>
        <StatCell label={t("dash.total")} value={fmtNum(docs.length)} onClick={() => navigate({ page: "documents" })} />
        <StatCell label={t("dash.incomingMonth")} value={fmtNum(docs.filter((d) => d.kind === "incoming" && d.date.startsWith(month)).length)} onClick={() => navigate({ page: "incoming" })} />
        <StatCell label={t("dash.outgoingMonth")} value={fmtNum(docs.filter((d) => d.kind === "outgoing" && d.date.startsWith(month)).length)} onClick={() => navigate({ page: "outgoing" })} />
        <StatCell label={t("dash.needsFollowup")} value={fmtNum(follow.length)} tone={follow.length ? "warning" : undefined} onClick={() => navigate({ page: "followup" })} />
      </StatBar>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <CardHeader
              title={t("dash.last12")}
              description={<span className="flex items-center gap-3"><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-accent" />{t("kind.incoming")}</span><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-accent/40" />{t("kind.outgoing")} +</span></span>}
              actions={<Button size="sm" variant="ghost" onClick={() => navigate({ page: "reports" })}>{t("page.reports")}<Arrow /></Button>}
            />
            <CardBody><MonthBars data={months} /></CardBody>
          </Card>
          <Card>
            <CardHeader title={t("dash.recent")} actions={<Button size="sm" variant="ghost" onClick={() => navigate({ page: "documents" })}>{t("page.documents")}<Arrow /></Button>} />
            {recent.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted">{t("list.empty")}</p>
            ) : (
              <ul className="u-stagger divide-y divide-border">
                {recent.map((d) => (
                  <li key={d.id}>
                    <button type="button" onClick={() => navigate({ page: "doc", id: d.id })} className="row-y flex w-full items-center gap-3 px-5 text-start transition-colors hover:bg-surface-2">
                      <span className="tabular w-20 shrink-0 truncate text-xs font-medium" dir="auto">{d.number || "—"}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm" dir="auto">{d.subject || t("doc.untitled")}</span>
                        <span className="block truncate text-xs text-muted" dir="auto">{t(`kind.${d.kind}`)} · {d.party || "—"}</span>
                      </span>
                      <span className="tabular hidden shrink-0 text-xs text-muted sm:block">{fmtDate(d.date, lang)}</span>
                      <StatusBadge s={d.status} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <CardHeader title={t("dash.dueSoon")} />
            {due.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted">{t("dash.nothingDue")}</p>
            ) : (
              <ul className="u-stagger divide-y divide-border">
                {due.map((d) => (
                  <li key={d.id}>
                    <button type="button" onClick={() => navigate({ page: "doc", id: d.id })} className={cn("row-y flex w-full items-center gap-3 px-5 text-start hover:bg-surface-2", daysBetween(todayISO(), d.dueDate!) < 0 && "bg-danger-soft/40")}>
                      <span className="min-w-0 flex-1 truncate text-sm" dir="auto">{d.subject}</span>
                      <DueLabel due={d.dueDate} status={d.status} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <CardHeader title={t("dash.byKind")} />
            <CardBody>
              <HBars rows={DOC_KINDS.map((k) => ({ label: t(`kind.${k}`), value: docs.filter((d) => d.kind === k).length }))} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={t("dash.quick")} />
            <CardBody className="grid grid-cols-2 gap-2 [&_button_svg]:text-accent">
              <Button className="h-11 justify-start" onClick={async () => importFiles(await pickFiles())}><FolderInput />{t("dash.importFiles")}</Button>
              <Button className="h-11 justify-start" onClick={() => navigate({ page: "newDoc", kind: "decision" })}><FilePlus2 />{t("kind.decision")}</Button>
              <div className="col-span-2 mt-2 flex items-center gap-2 rounded-md bg-surface-2 px-3 py-2 text-xs text-muted">
                <HardDrive className="size-4" />
                {t("dash.storage")}
                <span className="tabular ms-auto font-semibold text-fg" dir="ltr">{formatBytes(bytes)}</span>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </Page>
  );
}
