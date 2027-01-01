import type { AppState, Session } from "./types";
import { localDay } from "./review.ts";
import { weeklyTarget, isPlannedRestDay } from "./weekly.ts";
import { startOfWeek, endOfWeek } from "date-fns";

// Activity dates use the completion day. Streaks retain the legacy start-day rule.
export function completedSessions(sessions:Session[],now:Date) {
  return sessions.filter(s=>Number.isFinite(Date.parse(s.endedAt))&&Date.parse(s.endedAt)<=now.getTime());
}
export function sessionsToday(sessions:Session[],now:Date) {
  const day=localDay(now);
  return completedSessions(sessions,now).filter(s=>localDay(new Date(s.endedAt))===day);
}
export function sessionsInWeek(sessions:Session[],reference:Date,now:Date) {
  const from=startOfWeek(reference,{weekStartsOn:1}).getTime(),to=endOfWeek(reference,{weekStartsOn:1}).getTime();
  return completedSessions(sessions,now).filter(s=>Date.parse(s.endedAt)>=from&&Date.parse(s.endedAt)<=to);
}
export function dashboardSummary(state:AppState,now:Date) {
  const today=sessionsToday(state.sessions,now),week=sessionsInWeek(state.sessions,now,now);
  const target=weeklyTarget(state.settings);
  return {todayMinutes:today.reduce((n,s)=>n+s.durationMinutes,0),todaySessions:today.length,
    weekMinutes:week.reduce((n,s)=>n+s.durationMinutes,0),target,rest:isPlannedRestDay(state.settings,now)};
}
