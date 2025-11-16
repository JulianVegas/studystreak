import { useEffect, useMemo, useState } from "react";
import "./App.css";
import type { AppState, Session, StudySettings } from "./types";
import { loadState, saveState } from "./storage";
import {
  addSession,
  addSubject,
  archiveSubject,
  deleteSession,
  getDefaultState,
  updateSession,
} from "./state";
import { Header } from "./components/Header";
import { TodaySummary } from "./components/TodaySummary";
import { WeekView } from "./components/WeekView";
import { StartSessionModal } from "./components/StartSessionModal";
import { isSameDay } from "./dateUtils";
import Onboarding from "./components/Onboarding";
import Settings from "./components/Settings";
import RecentSessions from "./components/RecentSessions";
import EditSessionModal from "./components/EditSessionModal";
import SubjectsOverview from "./components/SubjectsOverview";
import SubjectDetail from "./components/SubjectDetail";

type MainView = "today" | "week" | "subjects" | "history" | "settings";

function App() {
  const [state, setState] = useState<AppState>(
    () => loadState() ?? getDefaultState(),
  );
  const [view, setView] = useState<MainView>("today");
  const [isModalOpen, setModalOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    if (state.settings.darkMode) {
      document.body.classList.add("studystreak-dark");
    } else {
      document.body.classList.remove("studystreak-dark");
    }
  }, [state.settings.darkMode]);

  const currentStreak = useMemo(
    () => getCurrentStreak(state.sessions, state.settings.streakThresholdMinutes),
    [state.sessions, state.settings.streakThresholdMinutes],
  );

  const longestStreak = useMemo(
    () => getLongestStreak(state.sessions, state.settings.streakThresholdMinutes),
    [state.sessions, state.settings.streakThresholdMinutes],
  );

  const handleCreateSubject = (name: string): string => {
    let newId = "";
    setState((prev) => {
      const updated = addSubject(prev, name);
      newId = updated.subjects[updated.subjects.length - 1]?.id ?? "";
      return updated;
    });
    return newId;
  };

  const handleSaveSession = (
    subjectId: string,
    durationMinutes: number,
    note?: string,
  ) => {
    const startedAt = new Date();
    const endedAt = new Date(startedAt.getTime() + durationMinutes * 60000);
    setState((prev) =>
      addSession(prev, {
        subjectId,
        startedAt: startedAt.toISOString(),
        endedAt: endedAt.toISOString(),
        durationMinutes,
        note,
      }),
    );
  };

  const handleDeleteSession = (sessionId: string) => {
    setState((prev) => deleteSession(prev, sessionId));
    setEditingSessionId((current) => (current === sessionId ? null : current));
  };

  const handleEditSession = (sessionId: string) => {
    setEditingSessionId(sessionId);
  };

  const handleSaveEditedSession = (
    sessionId: string,
    subjectId: string,
    durationMinutes: number,
    note?: string,
  ) => {
    const original = state.sessions.find((session) => session.id === sessionId);
    if (!original) {
      return;
    }
    const startedAt = original.startedAt;
    const endedAt = new Date(
      new Date(startedAt).getTime() + durationMinutes * 60000,
    ).toISOString();
    const normalizedNote = note?.trim() || undefined;
    setState((prev) =>
      updateSession(prev, sessionId, {
        subjectId,
        durationMinutes,
        note: normalizedNote,
        endedAt,
      }),
    );
    setEditingSessionId(null);
  };

  const handleSettingsChange = (newSettings: StudySettings) => {
    setState((prev) => ({
      ...prev,
      settings: newSettings,
    }));
  };

  const handleArchiveSubject = (subjectId: string) => {
    setState((prev) => archiveSubject(prev, subjectId));
  };


  const activeSubjects = state.subjects.filter((subject) => !subject.archived);
  const allSubjects = state.subjects;

  useEffect(() => {
    if (view !== "subjects") {
      return;
    }
    if (activeSubjects.length === 0) {
      if (selectedSubjectId !== null) {
        setSelectedSubjectId(null);
      }
      return;
    }
    if (!selectedSubjectId || !activeSubjects.some((s) => s.id === selectedSubjectId)) {
      setSelectedSubjectId(activeSubjects[0].id);
    }
  }, [view, activeSubjects, selectedSubjectId]);
  const isOnboarded = state.subjects.length > 0;

  if (!isOnboarded) {
    return (
      <div className="app-shell">
        <Onboarding
          onComplete={(initialSubjects, dailyTargetMinutes) => {
            setState((prev) => {
              let nextState = prev;
              initialSubjects.forEach((subjectName) => {
                if (subjectName.trim()) {
                  nextState = addSubject(nextState, subjectName.trim());
                }
              });
              return {
                ...nextState,
                settings: {
                  ...nextState.settings,
                  dailyTargetMinutes,
                },
              };
            });
          }}
        />
      </div>
    );
  }

  const editingSession = editingSessionId
    ? state.sessions.find((session) => session.id === editingSessionId) ?? null
    : null;

  return (
    <div className="app-shell">
      <Header currentStreak={currentStreak} longestStreak={longestStreak} />
      <div className="content-column">
        <div className="tab-bar">
          <button
            className={`tab-button ${view === "today" ? "tab-button--active" : ""}`}
            onClick={() => setView("today")}
            type="button"
          >
            Today
          </button>
          <button
            className={`tab-button ${view === "week" ? "tab-button--active" : ""}`}
            onClick={() => setView("week")}
            type="button"
          >
            This week
          </button>
          <button
            className={`tab-button ${view === "subjects" ? "tab-button--active" : ""}`}
            onClick={() => setView("subjects")}
            type="button"
          >
            Subjects
          </button>
          <button
            className={`tab-button ${
              view === "history" ? "tab-button--active" : ""
            }`}
            onClick={() => setView("history")}
            type="button"
          >
            History
          </button>
          <button
            className={`tab-button ${
              view === "settings" ? "tab-button--active" : ""
            }`}
            onClick={() => setView("settings")}
            type="button"
          >
            Settings
          </button>
        </div>

        {view === "today" && (
          <TodaySummary
            sessions={state.sessions}
            subjects={activeSubjects}
            settings={state.settings}
          />
        )}

        {view === "history" && (
          <RecentSessions
            sessions={state.sessions}
            subjects={allSubjects}
            maxCount={50}
            onEdit={handleEditSession}
            onDelete={handleDeleteSession}
          />
        )}

        {view === "week" && (
          <WeekView
            sessions={state.sessions}
            subjects={activeSubjects}
            settings={state.settings}
          />
        )}

        {view === "subjects" && (
          <>
            <div className="card">
              <SubjectsOverview
                subjects={activeSubjects}
                sessions={state.sessions}
                selectedSubjectId={selectedSubjectId}
                onSelectSubject={setSelectedSubjectId}
              />
            </div>
            <div className="card">
              <SubjectDetail
                subject={
                  selectedSubjectId
                    ? activeSubjects.find((s) => s.id === selectedSubjectId) ?? null
                    : null
                }
                sessions={state.sessions}
              />
            </div>
          </>
        )}

        {view === "settings" && (
          <Settings
            settings={state.settings}
            subjects={allSubjects}
            onChange={handleSettingsChange}
            onArchiveSubject={handleArchiveSubject}
          />
        )}
      </div>

      <button
        className="primary-button"
        type="button"
        onClick={() => setModalOpen(true)}
      >
        Start study session
      </button>

      <StartSessionModal
        isOpen={isModalOpen}
        onClose={() => setModalOpen(false)}
        subjects={activeSubjects}
        onCreateSubject={handleCreateSubject}
        onSaveSession={(subjectId, duration, note) => {
          handleSaveSession(subjectId, duration, note);
          setModalOpen(false);
        }}
      />
      <EditSessionModal
        isOpen={Boolean(editingSession)}
        session={editingSession}
        subjects={allSubjects}
        onClose={() => setEditingSessionId(null)}
        onSave={handleSaveEditedSession}
      />
    </div>
  );
}

export default App;

function getDailyMinutesForDate(sessions: Session[], date: Date): number {
  return sessions.reduce((sum, session) => {
    const sessionDate = new Date(session.startedAt);
    if (isSameDay(sessionDate, date)) {
      return sum + session.durationMinutes;
    }
    return sum;
  }, 0);
}

function getCurrentStreak(
  sessions: Session[],
  thresholdMinutes: StudySettings["streakThresholdMinutes"],
): number {
  if (sessions.length === 0) {
    return 0;
  }

  const sortedDates = [...sessions]
    .map((session) => new Date(session.startedAt))
    .sort((a, b) => a.getTime() - b.getTime());

  const earliestDay = sortedDates[0];
  earliestDay.setHours(0, 0, 0, 0);

  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  let streak = 0;

  while (cursor >= earliestDay) {
    const minutes = getDailyMinutesForDate(sessions, cursor);
    if (minutes >= thresholdMinutes) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

function getLongestStreak(
  sessions: Session[],
  thresholdMinutes: StudySettings["streakThresholdMinutes"],
): number {
  if (sessions.length === 0) {
    return 0;
  }

  const totals = sessions.reduce<Map<string, number>>((acc, session) => {
    const dayKey = toDayKey(new Date(session.startedAt));
    acc.set(dayKey, (acc.get(dayKey) ?? 0) + session.durationMinutes);
    return acc;
  }, new Map());

  const dayKeys = Array.from(totals.keys()).sort();
  if (dayKeys.length === 0) {
    return 0;
  }

  let current = 0;
  let longest = 0;

  const cursor = parseDayKey(dayKeys[0]);
  const lastDay = parseDayKey(dayKeys[dayKeys.length - 1]);

  while (cursor <= lastDay) {
    const key = toDayKey(cursor);
    if ((totals.get(key) ?? 0) >= thresholdMinutes) {
      current += 1;
      longest = Math.max(longest, current);
    } else {
      current = 0;
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return longest;
}

function toDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDayKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}
