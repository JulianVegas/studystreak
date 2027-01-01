import { newId as uuidv4 } from "./id.ts";
import type { AppState, Session, Subject } from "./types";

export function getDefaultState(): AppState {
  return {
    subjects: [],
    sessions: [],
    settings: {
      dailyTargetMinutes: 120,
      streakThresholdMinutes: 30,
      darkMode: false,
    },
  };
}

export function addSubject(state: AppState, name: string): AppState {
  const newSubject: Subject = {
    id: uuidv4(),
    name,
    createdAt: new Date().toISOString(),
  };

  return {
    ...state,
    subjects: [...state.subjects, newSubject],
  };
}

export function renameSubject(
  state: AppState,
  subjectId: string,
  newName: string,
): AppState {
  return {
    ...state,
    subjects: state.subjects.map((subject) =>
      subject.id === subjectId ? { ...subject, name: newName } : subject,
    ),
  };
}

export function deleteSubject(state: AppState, subjectId: string): AppState {
  if (state.sessions.some(s => s.subjectId === subjectId) || state.topics?.some(t => t.subjectId === subjectId) ||
      state.focus?.subjectId === subjectId || state.assessments?.some(a => a.subjectId === subjectId)) return state;
  return {
    ...state,
    subjects: state.subjects.filter((subject) => subject.id !== subjectId),
  };
}

export function addSession(
  state: AppState,
  session: Omit<Session, "id">,
): AppState {
  const newSession: Session = { ...session, id: uuidv4() };

  return {
    ...state,
    sessions: [...state.sessions, newSession],
  };
}

export function updateSession(
  state: AppState,
  sessionId: string,
  updates: Partial<Omit<Session, "id">>,
): AppState {
  return {
    ...state,
    sessions: state.sessions.map((session) =>
      session.id === sessionId ? { ...session, ...updates } : session,
    ),
  };
}

export function deleteSession(
  state: AppState,
  sessionId: string,
): AppState {
  return {
    ...state,
    sessions: state.sessions.filter((session) => session.id !== sessionId),
  };
}

export function archiveSubject(state: AppState, subjectId: string): AppState {
  return {
    ...state,
    subjects: state.subjects.map((subject) =>
      subject.id === subjectId ? { ...subject, archived: true } : subject,
    ),
  };
}

export function unarchiveSubject(state: AppState, subjectId: string): AppState {
  return {
    ...state,
    subjects: state.subjects.map((subject) =>
      subject.id === subjectId ? { ...subject, archived: false } : subject,
    ),
  };
}

export function setSubjectTerm(state: AppState, subjectId: string, term: string): AppState {
  return { ...state, subjects: state.subjects.map(s => s.id === subjectId ? { ...s, term: term.trim() || undefined } : s) };
}

export function addTopic(state: AppState, subjectId: string, name: string): AppState {
  const trimmed = name.trim();
  if (!trimmed || !state.subjects.some(s => s.id === subjectId && !s.archived) ||
      state.topics?.some(t => t.subjectId === subjectId && t.name.toLowerCase() === trimmed.toLowerCase())) return state;
  return { ...state, topics: [...(state.topics ?? []), { id: uuidv4(), subjectId, name: trimmed, createdAt: new Date().toISOString() }] };
}

export function renameTopic(state: AppState, topicId: string, name: string): AppState {
  const trimmed = name.trim();
  const topic = state.topics?.find(t => t.id === topicId);
  if (!trimmed || !topic || state.topics?.some(t => t.id !== topicId && t.subjectId === topic.subjectId && t.name.toLowerCase() === trimmed.toLowerCase())) return state;
  return { ...state, topics: state.topics?.map(t => t.id === topicId ? { ...t, name: trimmed } : t) };
}
