"use client";

import type { ReactNode } from "react";
import { targetTime, useCountdown } from "./use-countdown";

/**
 * The date blocks' remaining time and "D-n", computed from the invitation's event time (the stored
 * countdown/pill numbers are only the design's placeholders). Renders nothing without an event time or
 * once it has passed, and holds its box with dashes until the first client tick so nothing jumps.
 */
export function LiveCells({ target, kind, seconds }: { target?: string; kind: "iv" | "c"; seconds?: boolean }) {
  const left = useCountdown(target);
  const over = !!left && left.d + left.h + left.m + left.s === 0;
  if (!targetTime(target) || over) return null;
  const cells: [number | undefined, string][] = [[left?.d, "Days"], [left?.h, "Hrs"], [left?.m, "Min"]];
  if (seconds) cells.push([left?.s, "Sec"]);
  return (
    <div className={`${kind}-countdown`}>
      {cells.map(([n, l]) => (
        <div className={`${kind}-cd`} key={l}>
          <div className="n">{n === undefined ? "--" : String(n).padStart(2, "0")}</div>
          <div className="l">{l}</div>
        </div>
      ))}
    </div>
  );
}

/** "D-12" by calendar date, "D-DAY" on the day, null after it. */
function ddayLabel(at: Date): string | null {
  const midnight = (d: Date) => new Date(d).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(at) - midnight(new Date())) / 86_400_000);
  return days < 0 ? null : days === 0 ? "D-DAY" : `D-${days}`;
}

function useDday(target?: string): string | null {
  const mounted = useCountdown(target) !== null; // its tick also rolls the date over at midnight
  const at = targetTime(target);
  return !at ? null : mounted ? ddayLabel(at) : "D-–";
}

/** Cute theme's date pill; `children` is the creator's label ("· 남았어요"). */
export function DdayPill({ target, children }: { target?: string; children: ReactNode }) {
  const label = useDday(target);
  return label ? (
    <div className="c-date-pill">
      <span className="en">{label}</span>
      {label !== "D-DAY" && <> {children}</>}
    </div>
  ) : null;
}

/** Developer theme's section badge. */
export function DdayBadge({ target }: { target?: string }) {
  const label = useDday(target);
  return label ? <span className="badge">{label}</span> : null;
}
