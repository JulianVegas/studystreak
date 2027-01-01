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
}
