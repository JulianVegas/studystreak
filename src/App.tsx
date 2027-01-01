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
  renameSubject,
  setSubjectTerm,
  addTopic,
  renameTopic,
  unarchiveSubject,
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
import FocusPanel from "./components/FocusPanel";
import CourseEditor from "./components/CourseEditor";
import { startFocus, pauseFocus, resumeFocus, finishFocus } from "./focus";
import { isPlannedRestDay } from "./weekly";
import ReviewPanel from "./components/ReviewPanel";
import PlannerPanel from "./components/PlannerPanel";
import KnowledgePanel from "./components/KnowledgePanel";
import { planWeek } from "./planner";
import { duePrompts, localDay } from "./review";

type MainView = "today" | "week" | "subjects" | "review" | "planner" | "knowledge" | "history" | "settings";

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
  const [reviewTopicId,setReviewTopicId]=useState<string|undefined>();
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
    topicId?: string,
  ) => {
    let next = state;
    if (subjectId === "new" && newSubjectName?.trim()) {
      next = addSubject(next, newSubjectName.trim());
      subjectId = next.subjects[next.subjects.length - 1].id;
    }
    if (!next.subjects.some(subject => subject.id === subjectId) || !Number.isFinite(durationMinutes) || durationMinutes <= 0) return;
    // Manual logs represent completed work, not a future session.
    const endedAt = new Date();
    const startedAt = new Date(endedAt.getTime() - durationMinutes * 60000);
    if (!Number.isFinite(startedAt.getTime())) return;
    if (topicId && !next.topics?.some(t => t.id === topicId && t.subjectId === subjectId)) return;
    commit(addSession(next, {
      subjectId,
      startedAt: startedAt.toISOString(),
      endedAt: endedAt.toISOString(),
      durationMinutes,
      note,
      topicId,
      mode: "manual",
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
    // Preserve recorded wall-clock endpoints; they can include pauses.
    const endedAt = original.endedAt;
    const normalizedNote = note?.trim() || undefined;
    commit(
      updateSession(state, sessionId, {
        subjectId,
        topicId: original.subjectId === subjectId ? original.topicId : undefined,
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
    if (state.focus?.subjectId === subjectId) return;
    commit(archiveSubject(state, subjectId));
  };


  const plan = planWeek(state, now);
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
          <button type="button" className={`tab-button ${view === "review" ? "tab-button--active" : ""}`} onClick={()=>{setReviewTopicId(undefined);setView("review");}}>Review</button>
          <button type="button" className={`tab-button ${view === "knowledge" ? "tab-button--active" : ""}`} onClick={()=>setView("knowledge")}>Knowledge</button>
          <button type="button" className={`tab-button ${view === "planner" ? "tab-button--active" : ""}`} onClick={()=>setView("planner")}>Planner</button>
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
          <>
            {isPlannedRestDay(state.settings, now) && <section className="card rest-card"><h2>Planned rest day</h2><p>Your weekly goal is still yours to adjust. Rest is part of the plan.</p></section>}
            <FocusPanel
              state={state}
              onStart={(subject, topic, mode, target, rest) => commit(startFocus(state, subject, topic, mode, target, rest, Date.now()))}
              onPause={() => state.focus && commit({...state, focus: pauseFocus(state.focus, Date.now())})}
              onResume={() => state.focus && commit({...state, focus: resumeFocus(state.focus, Date.now())})}
              onFinish={takeBreak => commit(finishFocus(state, Date.now(), state.focus?.note, takeBreak))}
              onNote={note => state.focus && commit({...state, focus: {...state.focus, note}})}
              onDiscard={() => commit({...state, focus: undefined})}
              onEndBreak={() => commit({...state, breakUntil: undefined})}
            />
            <section className="card daily-review">
              <p className="eyebrow">REVIEW QUEUE</p>
              <h2>{duePrompts(state,localDay(now)).length} prompts due</h2>
              <p className="muted">A few minutes of retrieval practice can make your next study session more useful.</p>
              <button type="button" onClick={()=>{setReviewTopicId(undefined);setView("review");}}>Open review workspace</button>
            </section>
            <section className="card planner-overview"><p className="eyebrow">ACADEMIC PLANNER</p><h2>{plan.upcoming.length} assessments due in 7 days</h2>{plan.overdue.length>0&&<p>{plan.overdue.length} past deadline</p>}<button type="button" onClick={()=>setView("planner")}>Open academic planner</button></section>
            <TodaySummary sessions={state.sessions} subjects={allSubjects} settings={state.settings} />
          </>
        )}
        {view !== "today" && state.focus && <section className="card active-focus-banner">
          <p>Focus session {state.focus.runningSince ? "in progress" : "paused"}</p>
          <button type="button" onClick={() => setView("today")}>Return to timer</button>
        </section>}

        {view === "planner" && <PlannerPanel state={state} now={now} onChange={commit} onCourses={()=>setView("subjects")} onSettings={()=>setView("settings")} />}
        {view === "knowledge" && <KnowledgePanel state={state} now={now} onCourses={()=>setView("subjects")} onPractice={id=>{setReviewTopicId(id);setView("review");}} />}
        {view === "review" && <ReviewPanel key={reviewTopicId ?? "all"} initialTopicId={reviewTopicId} state={state} onChange={commit} onCourses={()=>setView("subjects")} />}
        {view === "history" && (
          <RecentSessions
            sessions={state.sessions}
            subjects={allSubjects}
            topics={state.topics ?? []}
            maxCount={50}
            onEdit={handleEditSession}
            onDelete={handleDeleteSession}
          />
        )}

        {view === "week" && (
          <WeekView
            sessions={state.sessions}
            subjects={allSubjects}
            settings={state.settings}
          />
        )}

        {view === "subjects" && (
          <>
            <CourseEditor key={effectiveSubjectId ?? "no-course"}
              subject={activeSubjects.find(s => s.id === effectiveSubjectId) ?? null}
              topics={state.topics ?? []}
              onAddSubject={name => {
                const next = addSubject(state, name);
                commit(next);
                setSelectedSubjectId(next.subjects[next.subjects.length - 1].id);
              }}
              onRenameSubject={(id, name) => commit(renameSubject(state, id, name))}
              onTerm={(id, term) => commit(setSubjectTerm(state, id, term))}
              onAddTopic={(id, name) => {
                const next = addTopic(state, id, name);
                if (next === state) return false;
                commit(next);
                return true;
              }}
              onRenameTopic={(id, name) => {
                const next = renameTopic(state, id, name);
                if (next === state) return false;
                commit(next);
                return true;
              }}
            />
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
              onUnarchiveSubject={id => commit(unarchiveSubject(state,id))}
              activeFocusSubjectId={state.focus?.subjectId}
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
        Log study session
      </button>

      {isModalOpen && <StartSessionModal
        onClose={() => setModalOpen(false)}
        subjects={activeSubjects}
        topics={state.topics ?? []}
        onSaveSession={(subjectId, duration, note, newSubjectName, topicId) => {
          handleSaveSession(subjectId, duration, note, newSubjectName, topicId);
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
