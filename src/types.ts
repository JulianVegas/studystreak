export interface Subject {
  id: string; // uuid
  name: string;
  createdAt: string; // ISO date
  archived?: boolean;
}

export interface Session {
  id: string; // uuid
  subjectId: string;
  startedAt: string; // ISO timestamp
  endedAt: string; // ISO timestamp
  durationMinutes: number;
  note?: string;
}

export interface StudySettings {
  dailyTargetMinutes: number; // e.g. 120
  streakThresholdMinutes: number; // min minutes for a “day counts”
  darkMode: boolean;
}

export interface AppState {
  subjects: Subject[];
  sessions: Session[];
  settings: StudySettings;
}
