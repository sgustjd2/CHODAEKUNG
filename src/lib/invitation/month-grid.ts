import type { CalendarDay, Line } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The month card for `iso` (`YYYY-MM-DD…`) with that day marked; null without a date. Read from the
 * string, not a Date, so the server and every guest's timezone agree. */
export function calendarFor(iso?: string): { monthLabel: Line; days: CalendarDay[] } | null {
  const [y, m, d] = (iso ?? "").slice(0, 10).split("-").map(Number);
  if (!y || !m || m > 12 || !d) return null;
  return { monthLabel: [`${MONTHS[m - 1]} `, { text: String(y), em: true }], days: monthGrid(y, m - 1, d) };
}

/** Sun-first month grid: leading/trailing days dimmed, `highlight` (1-based day) marked as the
 * event day. Shared by the romantic sample and the wizard's blank-start date fill. */
export function monthGrid(year: number, month0: number, highlight: number): CalendarDay[] {
  const lead = new Date(year, month0, 1).getDay();
  const daysInMonth = new Date(year, month0 + 1, 0).getDate();
  const prevMonthDays = new Date(year, month0, 0).getDate();
  const cells: CalendarDay[] = [];
  for (let i = lead - 1; i >= 0; i--) cells.push({ n: prevMonthDays - i, dim: true });
  for (let d = 1; d <= daysInMonth; d++) cells.push(d === highlight ? { n: d, today: true } : { n: d });
  let next = 1;
  while (cells.length % 7 !== 0) cells.push({ n: next++, dim: true });
  return cells;
}
