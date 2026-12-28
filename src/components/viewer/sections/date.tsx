import { Rich } from "../rich-text";
import { Editable } from "../editable";
import { LiveCells } from "../live-countdown";
import type { DateContent } from "@/lib/invitation/types";
import { calendarFor } from "@/lib/invitation/month-grid";

export function DateSection({ content, target }: { content: DateContent; target?: string }) {
  const { eyebrow, title, calendar, countdown, tint } = content;
  // The stored calendar only says "show one" (and keeps the weekday labels); the month is the event's.
  const month = calendarFor(target);
  return (
    <div className={`iv-section${tint ? " iv-tint" : ""}`}>
      <div className="iv-eb"><Editable path="eyebrow">{eyebrow}</Editable></div>
      <div className="iv-title">
        <Editable path="title" multiline><Rich lines={title} /></Editable>
      </div>

      {calendar && month && (
        <div className="iv-calendar">
          <div className="iv-cal-head">
            <Rich lines={[month.monthLabel]} />
          </div>
          <div className="iv-cal-grid">
            {calendar.weekdays.map((w, i) => (
              <div key={`h${i}`} className="iv-cal-day head"><Editable path={`calendar.weekdays.${i}`}>{w}</Editable></div>
            ))}
            {month.days.map((d, i) => (
              <div key={i} className={`iv-cal-day${d.dim ? " dim" : ""}${d.today ? " today" : ""}`}>{d.n}</div>
            ))}
          </div>
        </div>
      )}

      {countdown && <LiveCells target={target} kind="iv" seconds />}
    </div>
  );
}
