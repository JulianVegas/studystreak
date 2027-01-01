import { useEffect, useState } from "react";
import "./App.css";
import type { AppState, StudySettings } from "./types";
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
import { getStreaks } from "./streaks";
import DataBackup from "./components/DataBackup";
import Onboarding from "./components/Onboarding";
import Settings from "./components/Settings";
import RecentSessions from "./components/RecentSessions";
import EditSessionModal from "./components/EditSessionModal";
import SubjectsOverview from "./components/SubjectsOverview";
import SubjectDetail from "./components/SubjectDetail";

type MainView = "today" | "week" | "subjects" | "history" | "settings";

function App() {
  const [loaded] = useState(loadState);
  const [state, setState] = useState<AppState>(() => loaded.state ?? getDefaultState());
  const [storageBlocked, setStorageBlocked] = useState(loaded.error !== null);
  const [storageError, setStorageError] = useState(loaded.error);
  const [now, setNow] = useState(() => new Date());
  const commit = (next: AppState) => {
    setState(next);
    setNow(new Date());
    if (storageBlocked) return;
    try {
      saveState(next);
      setStorageError(null);
    } catch {
      setStorageError("Could not save on this device. Download a backup before leaving.");
    }
  };
  const restore = (next: AppState) => {
    try {
      saveState(next);
      setState(next);
      setStorageBlocked(false);
      setStorageError(null);
      setView("today");
      setSelectedSubjectId(null);
      setEditingSessionId(null);
      setModalOpen(false);
      return true;
    } catch {
      return false;
    }
  };
  const [view, setView] = useState<MainView>("today");
  const [isModalOpen, setModalOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setNow(new Date());
    const timer = window.setInterval(sync, 60_000);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  useEffect(() => {
    if (state.settings.darkMode) {
      document.body.classList.add("studystreak-dark");
    } else {
      document.body.classList.remove("studystreak-dark");
    }
  }, [state.settings.darkMode]);

  const { current: currentStreak, longest: longestStreak } = getStreaks(state.sessions, state.settings.streakThresholdMinutes, now);

  const handleSaveSession = (
    subjectId: string,
    durationMinutes: number,
    note?: string,
    newSubjectName?: string,
  ) => {
    let next = state;
    if (subjectId === "new" && newSubjectName?.trim()) {
      next = addSubject(next, newSubjectName.trim());
      subjectId = next.subjects[next.subjects.length - 1].id;
    }
    if (!next.subjects.some(subject => subject.id === subjectId) || !Number.isFinite(durationMinutes) || durationMinutes <= 0) return;
    const startedAt = new Date();
    const endedAt = new Date(startedAt.getTime() + durationMinutes * 60000);
    if (!Number.isFinite(endedAt.getTime())) return;
    commit(addSession(next, {
      subjectId,
      startedAt: startedAt.toISOString(),
      endedAt: endedAt.toISOString(),
      durationMinutes,
      note,
    }));
  };

  const handleDeleteSession = (sessionId: string) => {
    commit(deleteSession(state, sessionId));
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
    if (!original || !Number.isFinite(durationMinutes) || durationMinutes <= 0 ||
        !state.subjects.some(subject => subject.id === subjectId)) return;
    const end = new Date(new Date(original.startedAt).getTime() + durationMinutes * 60000);
    if (!Number.isFinite(end.getTime())) return;
    const endedAt = end.toISOString();
    const normalizedNote = note?.trim() || undefined;
    commit(
      updateSession(state, sessionId, {
        subjectId,
        durationMinutes,
        note: normalizedNote,
        endedAt,
      }),
    );
    setEditingSessionId(null);
  };

  const handleSettingsChange = (newSettings: StudySettings) => {
    commit({ ...state, settings: newSettings });
  };

  const handleArchiveSubject = (subjectId: string) => {
    commit(archiveSubject(state, subjectId));
  };


  const activeSubjects = state.subjects.filter((subject) => !subject.archived);
  const allSubjects = state.subjects;

  const effectiveSubjectId = activeSubjects.some(subject => subject.id === selectedSubjectId)
    ? selectedSubjectId : activeSubjects[0]?.id ?? null;
  const warning = storageError ? <p className="card" role="alert">{storageError}</p> : null;
  const backup = <DataBackup state={state} original={loaded.raw} onRestore={restore} />;
  const isOnboarded = state.subjects.length > 0;

  if (!isOnboarded) {
    return (
      <div className="app-shell">
        {warning}
        <Onboarding
          onComplete={(initialSubjects, dailyTargetMinutes) => {
            let nextState = state;
            initialSubjects.forEach((subjectName) => {
              if (subjectName.trim()) nextState = addSubject(nextState, subjectName.trim());
            });
            commit({
              ...nextState,
              settings: { ...nextState.settings, dailyTargetMinutes },
            });
          }}
        />
        {backup}
      </div>
    );
  }

  const editingSession = editingSessionId
    ? state.sessions.find((session) => session.id === editingSessionId) ?? null
    : null;

  return (
    <div className="app-shell">
      {warning}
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
                selectedSubjectId={effectiveSubjectId}
                onSelectSubject={setSelectedSubjectId}
              />
            </div>
            <div className="card">
              <SubjectDetail
                subject={
                  effectiveSubjectId
                    ? activeSubjects.find((s) => s.id === effectiveSubjectId) ?? null
                    : null
                }
                sessions={state.sessions}
              />
            </div>
          </>
        )}

        {view === "settings" && (
          <>
            <Settings
              settings={state.settings}
              subjects={allSubjects}
              onChange={handleSettingsChange}
              onArchiveSubject={handleArchiveSubject}
            />
            {backup}
          </>
        )}
      </div>

      <button
        className="primary-button"
        type="button"
        onClick={() => setModalOpen(true)}
      >
        Start study session
      </button>

      {isModalOpen && <StartSessionModal
        onClose={() => setModalOpen(false)}
        subjects={activeSubjects}
        onSaveSession={(subjectId, duration, note, newSubjectName) => {
          handleSaveSession(subjectId, duration, note, newSubjectName);
          setModalOpen(false);
        }}
      />}
      {editingSession && <EditSessionModal
        key={editingSession.id}
        session={editingSession}
        subjects={allSubjects}
        onClose={() => setEditingSessionId(null)}
        onSave={handleSaveEditedSession}
      />}
    </div>
  );
}

export default App;
