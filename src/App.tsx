import { useEffect, useState, useRef } from "react";
import "./App.css";
import "./Studio.css";
import type { AppState, StudySettings } from "./types";
import { loadState, STORAGE_KEY } from "./storage";
import { browserProfileWriter, type WriteResult } from "./profileWriter";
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
  removeTopic,
  purgeSubject,
} from "./state";
import { Header } from "./components/Header";
import { TodaySummary } from "./components/TodaySummary";
import { WeekView } from "./components/WeekView";
import { StartSessionModal } from "./components/StartSessionModal";
import { getStreaks } from "./streaks";
import DataBackup from "./components/DataBackup";
import { downloadStudyBackup } from "./backupDownload";
import Onboarding from "./components/Onboarding";
import Settings from "./components/Settings";
import RecentSessions from "./components/RecentSessions";
import EditSessionModal from "./components/EditSessionModal";
import SubjectsOverview from "./components/SubjectsOverview";
import SubjectDetail from "./components/SubjectDetail";
import FocusPanel from "./components/FocusPanel";
import CourseEditor from "./components/CourseEditor";
import { startFocus, pauseFocus, resumeFocus, finishFocus } from "./focus";
import ReviewPanel from "./components/ReviewPanel";
import PlannerPanel from "./components/PlannerPanel";
import KnowledgePanel from "./components/KnowledgePanel";
import WorkspaceNav, { type MainView } from "./components/WorkspaceNav";
import DailyBrief from "./components/DailyBrief";
import RemovalDialog, {type RemovalRequest} from "./components/RemovalDialog";


function App() {
  const [loaded] = useState(loadState);
  const [state, setState] = useState<AppState>(() => loaded.state ?? getDefaultState());
  const [writer]=useState(()=>browserProfileWriter(loaded.snapshot));
  const blocked=useRef(loaded.error!==null);
  const dirty=useRef(false);
  const outstanding=useRef(0);
  const sequence=useRef(0);
  const restoring=useRef(false);
  const [storageError,setStorageError]=useState(loaded.error);
  const [saving,setSaving]=useState(false);
  const [restoringUi,setRestoringUi]=useState(false);
  const [now, setNow] = useState(() => new Date());
  const conflictMessage="Another tab or application changed the saved profile. Your current draft has not been written over it. Download your draft, then reload the latest saved profile.";
  const reportWrite=(result:WriteResult)=>{
    if(result==="conflict"||writer.conflict){blocked.current=true;setStorageError(conflictMessage);}
    else if(result==="failed")setStorageError("Could not save on this device. Download a backup before leaving.");
    else {dirty.current=false;setStorageError(null);}
  };
  const commit = (next: AppState) => {
    if(restoring.current)return;
    setState(next);
    setNow(new Date());
    dirty.current=true;
    if(blocked.current)return;
    const id=++sequence.current;
    outstanding.current++;setSaving(true);
    void writer.write(next).then(result=>{
      outstanding.current--;setSaving(outstanding.current>0);
      if(result==="conflict"){blocked.current=true;setStorageError(conflictMessage);}
      if(id===sequence.current)reportWrite(result);
    });
  };
  const restore = async(next: AppState) => {
    if(restoring.current||outstanding.current>0)return false;
    restoring.current=true;setRestoringUi(true);
    const result=await writer.write(next);
    restoring.current=false;setRestoringUi(false);
    if(result!=="saved"){reportWrite(result);return false;}
    setState(next);
    setNow(new Date());
    blocked.current=writer.conflict;dirty.current=false;
    setStorageError(writer.conflict?conflictMessage:null);
    setView("today");
    setSelectedSubjectId(null);
    setEditingSessionId(null);
    setModalOpen(false);
    return true;
  };
  useEffect(()=>{
    const check=(event:StorageEvent)=>{
      if((event.key===STORAGE_KEY||event.key===null)&&writer.checkExternal()){
        blocked.current=true;setStorageError(conflictMessage);
      }
    };
    const guard=(event:BeforeUnloadEvent)=>{
      if(dirty.current||outstanding.current>0||restoring.current){event.preventDefault();event.returnValue="";}
    };
    window.addEventListener("storage",check);window.addEventListener("beforeunload",guard);
    return ()=>{window.removeEventListener("storage",check);window.removeEventListener("beforeunload",guard);};
  },[writer,conflictMessage]);
  const [view, setView] = useState<MainView>("today");
  const mainRef=useRef<HTMLElement>(null);
  const lastView=useRef(view);
  useEffect(()=>{if(lastView.current!==view){lastView.current=view;mainRef.current?.focus({preventScroll:true});window.scrollTo(0,0);}},[view]);
  const [reviewTopicId,setReviewTopicId]=useState<string|undefined>();
  const [isModalOpen, setModalOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [removal,setRemoval]=useState<RemovalRequest|null>(null);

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

  const handleArchiveSubject = (subjectId: string) => setRemoval({kind:"subject",id:subjectId,archiveOnly:true});


  const activeSubjects = state.subjects.filter((subject) => !subject.archived);
  const allSubjects = state.subjects;

  const effectiveSubjectId = activeSubjects.some(subject => subject.id === selectedSubjectId)
    ? selectedSubjectId : activeSubjects[0]?.id ?? null;
  const warning = storageError ? <section className="card storage-warning"><p role="alert">{storageError}</p><div className="action-row"><button type="button" onClick={()=>{try{downloadStudyBackup(state);}catch{setStorageError("Could not export this draft. Do not close this tab.");}}}>Download current draft</button>{writer.conflict&&<button type="button" onClick={()=>{if(window.confirm("Reload the latest saved profile? Download your current draft first if you want to preserve it.")){dirty.current=false;window.location.reload();}}}>Reload saved profile</button>}</div></section> : null;
  const saveStatus = <p className="save-status" role="status">{saving||restoringUi?"Saving locally…":storageError?"Not saved": "Saved on this device"}</p>;
  const backup = <DataBackup state={state} original={loaded.raw} onRestore={restore} />;
  const isOnboarded = state.subjects.length > 0;

  if (!isOnboarded) {
    return (
      <div className="app-shell setup-shell">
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
        <details className="setup-restore" open={!!storageError || undefined}><summary>Already have a StudyStreak backup?</summary>{backup}</details>
      </div>
    );
  }

  const editingSession = editingSessionId
    ? state.sessions.find((session) => session.id === editingSessionId) ?? null
    : null;

  return (
    <div className="app-shell workspace-shell">
      <a className="skip-link" href="#main-content">Skip to workspace</a>
      {warning}
      <div className="workspace-top"><Header onLog={()=>setModalOpen(true)} />{saveStatus}</div>
      <div className="workspace-layout" inert={restoringUi}>
      <WorkspaceNav view={view} onNavigate={v=>{if(v==="review")setReviewTopicId(undefined);setView(v);}}/>
      <main className="content-column workspace-content" id="main-content" tabIndex={-1} ref={mainRef} aria-label={view+" workspace"}>
        <div className="page-heading"><div><p className="eyebrow">STUDY WORKSPACE / {view === "today" ? "OVERVIEW" : view.toUpperCase()}</p><h2>{{today:state.focus?"Focus room":"Today",week:"Weekly activity",subjects:"Your subjects",review:"Review",planner:"Planner",knowledge:"Knowledge",history:"Study history",settings:"Preferences"}[view]}</h2></div><p className="page-date">{now.toLocaleDateString(undefined,{weekday:"short",month:"long",day:"numeric"})}</p></div>
        {view === "today" && (
          <div className={`today-layout${state.focus?" is-focusing":""}`}>
            <DailyBrief state={state} now={now} currentStreak={currentStreak} longestStreak={longestStreak} onNavigate={v=>{if(v==="review")setReviewTopicId(undefined);setView(v);}}/>
            <div className="today-focus">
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
            <TodaySummary part="activity" sessions={state.sessions} subjects={allSubjects} settings={state.settings} now={now} currentStreak={currentStreak} longestStreak={longestStreak} />
            </div>
          </div>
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
            now={now}
          />
        )}

        {view === "subjects" && (
          <>
            <div className="subject-workspace">
            <div className="subject-index">
            <div className="card">
              <SubjectsOverview
                subjects={activeSubjects}
                sessions={state.sessions}
                selectedSubjectId={effectiveSubjectId}
                onSelectSubject={setSelectedSubjectId}
              />
            </div>
            </div>
            <div className="subject-editor">
            <CourseEditor key={effectiveSubjectId ?? "no-course"}
              subject={activeSubjects.find(s => s.id === effectiveSubjectId) ?? null}
              topics={state.topics ?? []}
              onRemoveSubject={id=>setRemoval({kind:"subject",id})}
              onRemoveTopic={id=>setRemoval({kind:"topic",id})}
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
              <SubjectDetail
                subject={
                  effectiveSubjectId
                    ? activeSubjects.find((s) => s.id === effectiveSubjectId) ?? null
                    : null
                }
                sessions={state.sessions}
              />
            </div></div></div>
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
      </main>
      </div>
      {removal&&<RemovalDialog key={removal.kind+removal.id} state={state} request={removal} onClose={()=>setRemoval(null)} onArchive={()=>{if(removal.kind==="subject"&&state.focus?.subjectId!==removal.id)commit(archiveSubject(state,removal.id));setRemoval(null);}} onRemove={()=>{const next=removal.kind==="subject"?purgeSubject(state,removal.id):removeTopic(state,removal.id);if(next!==state)commit(next);setRemoval(null);}}/>}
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
