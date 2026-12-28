import { test, expect } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";

/** Vercel Hobby fails the whole deployment if one cron expression runs more than once a day, and a cron
 * pointing at a missing route fails silently (the DB keep-alive would just stop). */
test("vercel.json crons are once-a-day each and point at a real route", () => {
  const { crons } = JSON.parse(readFileSync("vercel.json", "utf8")) as { crons: { path: string; schedule: string }[] };
  expect(crons.length).toBeGreaterThan(0);
  for (const c of crons) {
    expect(c.schedule, "fixed minute + hour = at most once a day").toMatch(/^\d+ \d+ \* \* \*$/);
    expect(existsSync(`src/app${c.path}/route.ts`), c.path).toBe(true);
  }
});
