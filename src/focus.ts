import { newId as uuid } from "./id.ts";
import type { AppState, FocusDraft } from "./types";

export function focusElapsed(draft: FocusDraft, now: number): number {
  const elapsed = draft.elapsedMs + (draft.runningSince ? Math.max(0, now - Date.parse(draft.runningSince)) : 0);
  return draft.mode === "interval" ? Math.min(elapsed, (draft.targetMinutes ?? 0) * 60_000) : elapsed;
}

export function startFocus(state: AppState, subjectId: string, topicId: string | undefined, mode: FocusDraft["mode"], targetMinutes: number, breakMinutes: number, now: number): AppState {
  if (state.focus || !state.subjects.some(s => s.id === subjectId && !s.archived)) return state;
  if (topicId && !state.topics?.some(t => t.id === topicId && t.subjectId === subjectId)) return state;
  if (!Number.isFinite(now) || (mode === "interval" && (!Number.isInteger(targetMinutes) || targetMinutes < 1 || targetMinutes > 240 ||
      !Number.isInteger(breakMinutes) || breakMinutes < 1 || breakMinutes > 120))) return state;
  const startedAt = new Date(now).toISOString();
  const draft: FocusDraft = { subjectId, topicId, mode, startedAt, runningSince: startedAt, elapsedMs: 0,
    ...(mode === "interval" ? { targetMinutes, breakMinutes } : {}) };
  return { ...state, focus: draft, breakUntil: undefined };
}

export function pauseFocus(draft: FocusDraft, now: number): FocusDraft {
  return { ...draft, elapsedMs: focusElapsed(draft, now), runningSince: null };
}

export function resumeFocus(draft: FocusDraft, now: number): FocusDraft {
  if (draft.runningSince || (draft.mode === "interval" && focusElapsed(draft, now) >= (draft.targetMinutes ?? 0) * 60_000)) return draft;
  return { ...draft, runningSince: new Date(Math.max(now, Date.parse(draft.startedAt))).toISOString() };
}

export function finishFocus(state: AppState, now: number, note = "", takeBreak = false): AppState {
  const draft = state.focus;
  if (!draft) return state;
  const elapsed = focusElapsed(draft, now);
  // No phantom session for an accidental start/stop under one second.
  if (elapsed < 1000 || !Number.isFinite(elapsed)) return state;
  const end = Math.max(Date.parse(draft.startedAt), now);
  return {
    ...state,
    focus: undefined,
    breakUntil: takeBreak && draft.mode === "interval" ? new Date(end + (draft.breakMinutes ?? 0) * 60_000).toISOString() : undefined,
    sessions: [...state.sessions, {
      id: uuid(), subjectId: draft.subjectId, topicId: draft.topicId,
      startedAt: draft.startedAt, endedAt: new Date(end).toISOString(),
      durationMinutes: Math.round(elapsed / 600) / 100,
      note: note.trim() || undefined, mode: draft.mode,
    }],
  };
}
