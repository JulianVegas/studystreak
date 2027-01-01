import type { AppState } from "./types";

export const STORAGE_KEY = "studystreak_state_v1";
export const BACKUP_VERSION = 1;
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const nonempty = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const positive = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value > 0;
const date = (value: unknown): value is string => typeof value === "string" && Number.isFinite(Date.parse(value));

// Validate before accepting stored or imported data; never write malformed data.
export function validateState(value: unknown): AppState {
  if (!object(value) || !Array.isArray(value.subjects) || !Array.isArray(value.sessions) || !object(value.settings)) {
    throw new Error("Missing subjects, sessions or settings.");
  }
  const ids = new Set<string>();
  const sessionIds = new Set<string>();
  for (const subject of value.subjects) {
    if (!object(subject) || !nonempty(subject.id) || !nonempty(subject.name) || !date(subject.createdAt) ||
      (subject.archived !== undefined && typeof subject.archived !== "boolean") || ids.has(subject.id))
      throw new Error("Invalid or duplicate subject.");
    ids.add(subject.id);
  }
  for (const session of value.sessions) {
    if (!object(session) || !nonempty(session.id) || !nonempty(session.subjectId) || !ids.has(session.subjectId) ||
      !date(session.startedAt) || !date(session.endedAt) || Date.parse(session.endedAt) < Date.parse(session.startedAt) ||
      !positive(session.durationMinutes) || (session.note !== undefined && typeof session.note !== "string") || sessionIds.has(session.id))
      throw new Error("Invalid session, duplicate ID or missing subject.");
    sessionIds.add(session.id);
  }
  if (!positive(value.settings.dailyTargetMinutes) || !positive(value.settings.streakThresholdMinutes) || typeof value.settings.darkMode !== "boolean")
    throw new Error("Invalid study settings.");
  return value as unknown as AppState;
}

export function serializeBackup(state: AppState): string {
  return JSON.stringify({ format: "StudyStreak", version: BACKUP_VERSION, state: validateState(state) }, null, 2);
}

export function parseBackup(raw: string): AppState {
  const value: unknown = JSON.parse(raw);
  if (!object(value) || value.format !== "StudyStreak" || value.version !== BACKUP_VERSION)
    throw new Error("Unsupported StudyStreak backup format or version.");
  return validateState(value.state);
}

export type LoadResult = { state: AppState | null; error: string | null; raw: string | null };

export function loadState(storage?: Pick<Storage, "getItem">): LoadResult {
  let raw: string | null = null;
  try {
    raw = (storage ?? localStorage).getItem(STORAGE_KEY);
    return { state: raw === null ? null : validateState(JSON.parse(raw)), error: null, raw: null };
  } catch {
    return { state: null, error: "Existing study data could not be read. It has not been changed. Restore a valid backup or download the original data.", raw };
  }
}

export function saveState(state: AppState, storage?: Pick<Storage, "setItem">): void {
  (storage ?? localStorage).setItem(STORAGE_KEY, JSON.stringify(validateState(state)));
}
