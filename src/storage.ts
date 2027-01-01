import type { AppState } from "./types";
import { validDay, REVIEW_INTERVALS } from "./review.ts";
import { validEstimate } from "./planner.ts";

export const STORAGE_KEY = "studystreak_state_v1";
export const BACKUP_VERSION = 4;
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
      (subject.archived !== undefined && typeof subject.archived !== "boolean") ||
      (subject.term !== undefined && typeof subject.term !== "string") || ids.has(subject.id))
      throw new Error("Invalid or duplicate subject.");
    ids.add(subject.id);
  }
  const topicSubjects = new Map<string, string>();
  if (value.topics !== undefined && !Array.isArray(value.topics)) throw new Error("Invalid topic list.");
  for (const topic of value.topics ?? []) {
    if (!object(topic) || !nonempty(topic.id) || !nonempty(topic.subjectId) || !ids.has(topic.subjectId) ||
        !nonempty(topic.name) || !date(topic.createdAt) || topicSubjects.has(topic.id))
      throw new Error("Invalid topic, duplicate ID or missing subject.");
    topicSubjects.set(topic.id, topic.subjectId);
  }
  const validTopic = (topicId: unknown, subjectId: string) =>
    topicId === undefined || (typeof topicId === "string" && topicSubjects.get(topicId) === subjectId);
  for (const session of value.sessions) {
    if (!object(session) || !nonempty(session.id) || !nonempty(session.subjectId) || !ids.has(session.subjectId) ||
      !date(session.startedAt) || !date(session.endedAt) || Date.parse(session.endedAt) < Date.parse(session.startedAt) ||
      !positive(session.durationMinutes) || !validTopic(session.topicId, session.subjectId) ||
      (session.mode !== undefined && session.mode !== "manual" && session.mode !== "stopwatch" && session.mode !== "interval") ||
      (session.note !== undefined && typeof session.note !== "string") || sessionIds.has(session.id))
      throw new Error("Invalid session, duplicate ID or missing subject.");
    sessionIds.add(session.id);
  }
  if (!positive(value.settings.dailyTargetMinutes) || !positive(value.settings.streakThresholdMinutes) || typeof value.settings.darkMode !== "boolean")
    throw new Error("Invalid study settings.");
  const settings = value.settings;
  if (settings.weeklyTargetMinutes !== undefined && !positive(settings.weeklyTargetMinutes)) throw new Error("Invalid weekly target.");
  if (settings.studyDays !== undefined && (!Array.isArray(settings.studyDays) || !settings.studyDays.length ||
      settings.studyDays.some(day => !Number.isInteger(day) || day < 0 || day > 6) ||
      new Set(settings.studyDays).size !== settings.studyDays.length)) throw new Error("Invalid planned study days.");
  if (value.breakUntil !== undefined && !date(value.breakUntil)) throw new Error("Invalid break timer.");
  if (value.focus !== undefined) {
    const f = value.focus;
    if (!object(f) || !nonempty(f.subjectId) || !ids.has(f.subjectId) || !validTopic(f.topicId, f.subjectId) ||
        !date(f.startedAt) || (f.runningSince !== null && (!date(f.runningSince) || Date.parse(f.runningSince) < Date.parse(f.startedAt))) ||
        (f.note !== undefined && typeof f.note !== "string") || typeof f.elapsedMs !== "number" || !Number.isFinite(f.elapsedMs) || f.elapsedMs < 0 ||
        (f.mode !== "stopwatch" && f.mode !== "interval")) throw new Error("Invalid focus timer.");
    if (f.mode === "interval" && (!positive(f.targetMinutes) || !Number.isInteger(f.targetMinutes) || f.targetMinutes > 240 ||
        !positive(f.breakMinutes) || !Number.isInteger(f.breakMinutes) || f.breakMinutes > 120 ||
        f.elapsedMs > f.targetMinutes * 60_000)) throw new Error("Invalid focus interval.");
    if (f.mode === "stopwatch" && (f.targetMinutes !== undefined || f.breakMinutes !== undefined))
      throw new Error("Invalid stopwatch configuration.");
    if (value.breakUntil !== undefined) throw new Error("Focus and break cannot run simultaneously.");
  }
  const prompts = new Map<string, number>();
  if (value.reviewPrompts !== undefined && !Array.isArray(value.reviewPrompts)) throw new Error("Invalid review prompt list.");
  for (const prompt of value.reviewPrompts ?? []) {
    if (!object(prompt) || !nonempty(prompt.id) || prompts.has(prompt.id) || !nonempty(prompt.topicId) || !topicSubjects.has(prompt.topicId) ||
        !nonempty(prompt.question) || !nonempty(prompt.answerKey) || (prompt.source !== undefined && typeof prompt.source !== "string") ||
        !date(prompt.createdAt) || !positive(prompt.revision) || !Number.isInteger(prompt.revision) ||
        typeof prompt.stage !== "number" || !Number.isInteger(prompt.stage) || prompt.stage<0 || prompt.stage>REVIEW_INTERVALS.length ||
        !validDay(prompt.dueOn) || (prompt.archived !== undefined && typeof prompt.archived !== "boolean"))
      throw new Error("Invalid review prompt or missing topic.");
    prompts.set(prompt.id,prompt.revision);
  }
  if (value.reviewAttempts !== undefined && !Array.isArray(value.reviewAttempts)) throw new Error("Invalid review attempt list.");
  const attemptIds = new Set<string>();
  for (const attempt of value.reviewAttempts ?? []) {
    if (!object(attempt) || !nonempty(attempt.id) || attemptIds.has(attempt.id) || !nonempty(attempt.promptId) || !prompts.has(attempt.promptId) ||
        !positive(attempt.promptRevision) || !Number.isInteger(attempt.promptRevision) || attempt.promptRevision > (prompts.get(attempt.promptId) ?? 0) ||
        !nonempty(attempt.question) || !nonempty(attempt.answerKey) || (attempt.source !== undefined && typeof attempt.source !== "string") ||
        typeof attempt.response !== "string" || typeof attempt.couldNotRecall !== "boolean" ||
        (attempt.couldNotRecall ? !!attempt.response.trim() || attempt.rating !== "again" : !attempt.response.trim()) ||
        (attempt.confidence !== undefined && (typeof attempt.confidence !== "number" || !Number.isInteger(attempt.confidence) || attempt.confidence<1 || attempt.confidence>5)) ||
        (attempt.rating !== "again" && attempt.rating !== "partial" && attempt.rating !== "recalled") ||
        (attempt.correction !== undefined && typeof attempt.correction !== "string") ||
        !date(attempt.reviewedAt) || !validDay(attempt.reviewedOn) || !validDay(attempt.dueOnBefore) || !validDay(attempt.dueOnAfter) ||
        attempt.dueOnAfter<=attempt.reviewedOn ||
        typeof attempt.stageAfter !== "number" || !Number.isInteger(attempt.stageAfter) || attempt.stageAfter<0 || attempt.stageAfter>REVIEW_INTERVALS.length || attempt.scheduleVersion!==1)
      throw new Error("Invalid review record or missing prompt revision.");
    attemptIds.add(attempt.id);
  }
  if (value.assessments !== undefined && !Array.isArray(value.assessments)) throw new Error("Invalid assessment list.");
  const assessmentIds = new Set<string>();
  for (const a of value.assessments ?? []) {
    if (!object(a) || !nonempty(a.id) || assessmentIds.has(a.id) || !nonempty(a.subjectId) || !ids.has(a.subjectId) ||
        !nonempty(a.title) || !validDay(a.dueOn) || !validEstimate(a.remainingMinutes) || typeof a.done !== "boolean" ||
        (a.notes !== undefined && typeof a.notes !== "string")) throw new Error("Invalid assessment or missing subject.");
    assessmentIds.add(a.id);
  }
  return value as unknown as AppState;
}

export function serializeBackup(state: AppState): string {
  return JSON.stringify({ format: "StudyStreak", version: BACKUP_VERSION, state: validateState(state) }, null, 2);
}

export function parseBackup(raw: string): AppState {
  const value: unknown = JSON.parse(raw);
  if (!object(value) || value.format !== "StudyStreak" || (value.version !== 1 && value.version !== 2 && value.version !== 3 && value.version !== BACKUP_VERSION))
    throw new Error("Unsupported StudyStreak backup format or version.");
  return validateState(value.state);
}

export type LoadResult = { state: AppState | null; error: string | null; raw: string | null; snapshot: string | null | undefined };

export function loadState(storage?: Pick<Storage, "getItem">): LoadResult {
  let raw: string | null = null;
  let snapshot: string | null | undefined;
  try {
    raw = (storage ?? localStorage).getItem(STORAGE_KEY);
    snapshot=raw;
    return { state: raw === null ? null : validateState(JSON.parse(raw)), error: null, raw: null, snapshot };
  } catch {
    return { state: null, error: "Existing study data could not be read. It has not been changed. Restore a valid backup or download the original data.", raw, snapshot };
  }
}

export function saveState(state: AppState, storage?: Pick<Storage, "setItem">): void {
  (storage ?? localStorage).setItem(STORAGE_KEY, JSON.stringify(validateState(state)));
}
