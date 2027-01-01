import type { Session } from "./types";

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dayNumber(key: string): number {
  const [year, month, day] = key.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / 86400000;
}

// Calendar days, not rolling 24-hour periods, including across daylight savings.
export function getStreaks(sessions: Session[], threshold: number, now = new Date()) {
  const today = dayNumber(dayKey(now));
  const totals = new Map<number, number>();
  for (const session of sessions) {
    const date = new Date(session.startedAt);
    if (!Number.isFinite(date.getTime())) continue;
    const day = dayNumber(dayKey(date));
    if (day > today || !Number.isFinite(session.durationMinutes) || session.durationMinutes <= 0) continue;
    totals.set(day, (totals.get(day) ?? 0) + session.durationMinutes);
  }
  const qualifying = [...totals].filter(([, minutes]) => minutes >= threshold).map(([day]) => day).sort((a,b)=>a-b);
  let longest = 0;
  let run = 0;
  let previous: number | undefined;
  for (const day of qualifying) {
    run = previous === day - 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }
  // Today's target has not expired yet. Keep yesterday's streak until tomorrow.
  return { current: previous === today || previous === today - 1 ? run : 0, longest };
}
