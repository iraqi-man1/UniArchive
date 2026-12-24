import { useEffect, useState } from "react";
import { Minus, Square, X } from "lucide-react";
import { cn } from "../../lib/cn";
import { useT } from "../../lib/i18n";
import { isTauri, windowCtl } from "../../lib/native";

/** The desktop app draws its own window buttons (and dev shows them, so the layout can be checked in a browser). */
export const hasWindowButtons = isTauri || import.meta.env.DEV;

/** Two overlapping squares: Windows' "restore down" glyph. */
function RestoreIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.2">
      <rect x="2.5" y="4.5" width="9" height="9" rx="1" />
      <path d="M5 4.5V3.5a1 1 0 0 1 1-1h6.5a1 1 0 0 1 1 1V10a1 1 0 0 1-1 1h-1" />
    </svg>
  );
}

export function WindowButtons() {
  const t = useT();
  const [max, setMax] = useState(false);
  useEffect(() => {
    if (!isTauri) return;
    let un: (() => void) | undefined;
    const sync = () => windowCtl.isMaximized().then(setMax);
    sync();
    windowCtl.onResized(sync).then((u) => (un = u));
    return () => un?.();
  }, []);
  if (!hasWindowButtons) return null;
  const btn = "flex h-full w-[46px] items-center justify-center text-sidebar-fg transition-colors duration-150 hover:bg-white/10 hover:text-sidebar-strong";
  return (
    <div dir="ltr" className="flex h-full shrink-0 items-stretch">
      <button type="button" title={t("win.minimize")} aria-label={t("win.minimize")} className={btn} onClick={() => windowCtl.minimize()}>
        <Minus className="size-4" strokeWidth={1.5} />
      </button>
      <button type="button" title={max ? t("win.restore") : t("win.maximize")} aria-label={max ? t("win.restore") : t("win.maximize")} className={btn} onClick={() => windowCtl.toggleMaximize()}>
        {max ? <RestoreIcon /> : <Square className="size-3.5" strokeWidth={1.5} />}
      </button>
      <button type="button" title={t("win.close")} aria-label={t("win.close")} className={cn(btn, "hover:bg-[#c42b1c] hover:text-white")} onClick={() => windowCtl.close()}>
        <X className="size-[18px]" strokeWidth={1.5} />
      </button>
    </div>
  );
}
