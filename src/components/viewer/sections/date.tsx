import { Rich } from "../rich-text";
import { Editable } from "../editable";
import { LiveCells } from "../live-countdown";
import type { DateContent } from "@/lib/invitation/types";

export function DateSection({ content, target }: { content: DateContent; target?: string }) {
  const { eyebrow, title, calendar, countdown, tint } = content;
  return (
    <div className={`iv-section${tint ? " iv-tint" : ""}`}>
      <div className="iv-eb"><Editable path="eyebrow">{eyebrow}</Editable></div>
      <div className="iv-title">
        <Editable path="title" multiline><Rich lines={title} /></Editable>
      </div>

      {calendar && (
        <div className="iv-calendar">
          <div className="iv-cal-head">
            <Editable path="calendar.monthLabel"><Rich lines={[calendar.monthLabel]} /></Editable>
          </div>
          <div className="iv-cal-grid">
            {calendar.weekdays.map((w, i) => (
              <div key={`h${i}`} className="iv-cal-day head"><Editable path={`calendar.weekdays.${i}`}>{w}</Editable></div>
            ))}
            {calendar.days.map((d, i) => (
              <div key={i} className={`iv-cal-day${d.dim ? " dim" : ""}${d.today ? " today" : ""}`}>{d.n}</div>
            ))}
          </div>
        </div>
      )}

      {countdown && <LiveCells target={target} kind="iv" seconds />}
    </div>
  );
}
