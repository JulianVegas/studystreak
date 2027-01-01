export interface Subject {
  id: string;
  name: string;
  createdAt: string;
  archived?: boolean;
  term?: string;
}

export interface Topic {
  id: string;
  subjectId: string;
  name: string;
  createdAt: string;
}

export interface Session {
  id: string;
  subjectId: string;
  topicId?: string;
  startedAt: string;
  endedAt: string;
  durationMinutes: number;
  note?: string;
  mode?: "manual" | "stopwatch" | "interval";
}

export interface FocusDraft {
  subjectId: string;
  topicId?: string;
  startedAt: string;
  runningSince: string | null;
  elapsedMs: number;
  mode: "stopwatch" | "interval";
  targetMinutes?: number;
  breakMinutes?: number;
  note?: string;
}

export interface StudySettings {
  dailyTargetMinutes: number;
  streakThresholdMinutes: number;
  darkMode: boolean;
  weeklyTargetMinutes?: number;
  studyDays?: number[]; // JavaScript weekdays, 0 = Sunday
}

export interface AppState {
  subjects: Subject[];
  sessions: Session[];
  settings: StudySettings;
  topics?: Topic[];
  focus?: FocusDraft;
  breakUntil?: string;
  reviewPrompts?: ReviewPrompt[];
  reviewAttempts?: ReviewAttempt[];
  assessments?: Assessment[];
}

export type RecallRating = "again" | "partial" | "recalled";

export interface ReviewPrompt {
  id: string;
  topicId: string;
  question: string;
  answerKey: string;
  source?: string;
  createdAt: string;
  revision: number;
  stage: number;
  dueOn: string; // local calendar date YYYY-MM-DD
  archived?: boolean;
}

export interface ReviewAttempt {
  id: string;
  promptId: string;
  promptRevision: number;
  question: string;
  answerKey: string;
  source?: string;
  response: string;
  couldNotRecall: boolean;
  confidence?: number; // before reveal, 1–5
  rating: RecallRating; // learner's own assessment, not an external grade
  correction?: string;
  reviewedAt: string;
  reviewedOn: string;
  dueOnBefore: string;
  dueOnAfter: string;
  stageAfter: number;
  scheduleVersion: 1;
}

export interface Assessment {
  id: string;
  subjectId: string;
  title: string;
  dueOn: string;
  remainingMinutes?: number; // learner's estimate, not measured time
  done: boolean;
  notes?: string;
}
