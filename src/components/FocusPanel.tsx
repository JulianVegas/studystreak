import { useEffect, useState } from "react";
import type { AppState, FocusDraft } from "../types";
import { focusElapsed } from "../focus";
import { completedSessions } from "../dashboard";
import { localDay } from "../review";

function clock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return [...(seconds>=3600?[Math.floor(seconds / 3600)]:[]), Math.floor(seconds / 60) % 60, seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
}

interface Props {
  state: AppState;
  nowDate:Date;
  onStart: (subject: string, topic: string | undefined, mode: FocusDraft["mode"], target: number, rest: number) => void;
  onPause: () => void;
  onResume: () => void;
  onFinish: (takeBreak: boolean) => void;
  onNote: (note: string) => void;
  onDiscard: () => void;
  onEndBreak: () => void;
}

export default function FocusPanel({ state, nowDate, onStart, onPause, onResume, onFinish, onNote, onDiscard, onEndBreak }: Props) {
  const active = state.subjects.filter(s => !s.archived);
  const last=completedSessions(state.sessions,nowDate).filter(s=>active.some(a=>a.id===s.subjectId)).sort((a,b)=>Date.parse(b.endedAt)-Date.parse(a.endedAt))[0];
  const [preferred, setPreferred] = useState<string|null>(null);
  const subject = preferred&&active.some(s => s.id === preferred) ? preferred : last?.subjectId??active[0]?.id??"";
  const [topicChoice, setTopicChoice] = useState<string|null>(null);
  const topics = (state.topics ?? []).filter(t => t.subjectId === subject);
  const suggestedTopic=topicChoice??(last?.subjectId===subject?last?.topicId??"":"");
  const topic = topics.some(t => t.id === suggestedTopic) ? suggestedTopic : "";
  const [modeChoice, setMode] = useState<FocusDraft["mode"]|null>(null);
  const mode=modeChoice??(last?.subjectId===subject&&last.mode==="interval"?"interval":"stopwatch");
  const [target, setTarget] = useState(25);
  const [rest, setRest] = useState(5);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, []);
  const [quiet,setQuiet]=useState(false);
  const [configure,setConfigure]=useState(false);
  const draft = state.focus;
  if (draft) {
    const elapsed = focusElapsed(draft, now);
    const remaining = draft.mode === "interval" ? Math.max(0, (draft.targetMinutes ?? 0) * 60_000 - elapsed) : null;
    const complete = remaining === 0;
    const name = state.subjects.find(s => s.id === draft.subjectId)?.name ?? "Subject";
    const topicName = state.topics?.find(t => t.id === draft.topicId)?.name;
    return <section className={`focus-card focus-running observatory-room${quiet?" quiet":""}`}>
      <button type="button" className="quiet-toggle" aria-expanded={!quiet} onClick={()=>setQuiet(!quiet)}>{quiet?"Show notes":"Quiet mode"}</button>
      <div className="focus-stage"><div className="focus-session-meta"><p className="eyebrow">{name}</p>
      <h2>{topicName??name}</h2><p className="focus-kind">{draft.mode==="interval"?`Pomodoro · ${draft.targetMinutes??25} minute session`:"Stopwatch · at your own pace"}</p></div>
      <div className="focus-dial"><svg viewBox="0 0 260 260" aria-hidden="true"><circle className="dial-track" cx="130" cy="130" r="122"/><circle className="dial-progress" cx="130" cy="130" r="122" pathLength="100" strokeDasharray="100" strokeDashoffset={remaining===null?0:Math.max(0,100*(1-remaining/((draft.targetMinutes??1)*60000)))}/></svg><div className="focus-dial-copy"><small>{remaining===null?"ELAPSED":"TIME REMAINING"}</small><p className={`focus-clock${(remaining??elapsed)>=3600000?" long-clock":""}`} aria-label={remaining === null ? "Elapsed time" : "Time remaining"}>{clock(remaining ?? elapsed)}</p><span>{complete?"Complete":draft.runningSince?"Focusing":"Paused"}</span></div></div>
      <p role="status" className="focus-state">{complete ? "Focus interval finished. Save your session when ready." : draft.runningSince ? "In progress · time continues when this tab closes" : "Paused · study time is not accumulating"}</p>
      <div className="action-row focus-controls">
        {!complete && (draft.runningSince ? <button type="button" onClick={onPause}>Pause</button> : <button type="button" onClick={onResume}>Resume</button>)}
        <button type="button" onClick={() => { if (window.confirm("Discard this unsaved focus session?")) { onDiscard(); } }}>Discard</button>
      </div>

      <div className="action-row focus-finish">
        <button className="primary-button static" type="button" disabled={elapsed < 1000} onClick={() => {onFinish(false);}}>Finish and log</button>
        {draft.mode === "interval" && <button type="button" disabled={elapsed < 1000} onClick={() => {onFinish(true);}}>Log and take a break</button>}
      </div>
      </div>
      {!quiet&&<div className="observatory-notes"><p className="eyebrow">YOUR NOTEBOOK</p><h2>Session notes</h2><p>Capture an idea while it is fresh in your mind.</p><label className="stacked"><span className="sr-only">Session notes (optional)</span><textarea placeholder="What are you learning?" value={draft.note ?? ""} onChange={e => onNote(e.target.value)} rows={6} /></label><p className="notes-caption">Notes will stay with this study session.</p></div>}
    </section>;
  }
  if (state.breakUntil && Date.parse(state.breakUntil) > now) {
    return <section className="card focus-card"><p className="eyebrow">REST</p><h2>Take a break</h2>
      <p className="focus-clock">{clock(Date.parse(state.breakUntil) - now)}</p><p>Break time is not counted as study.</p>
      <button type="button" onClick={onEndBreak}>End break</button></section>;
  }
  const valid = !!subject && (mode === "stopwatch" || Number.isInteger(target) && target >= 1 && target <= 240 && Number.isInteger(rest) && rest >= 1 && rest <= 120);
  const subjectName=active.find(s=>s.id===subject)?.name??"";
  const topicName=topics.find(t=>t.id===topic)?.name;
  const lastDay=last?localDay(new Date(last.endedAt)):undefined;
  const yesterday=new Date(nowDate);yesterday.setDate(yesterday.getDate()-1);
  const continuing=!!last&&last.subjectId===subject&&last.topicId===(topic||undefined);
  const detail=continuing&&last?`Last studied ${lastDay===localDay(nowDate)?"today":lastDay===localDay(yesterday)?"yesterday":new Date(last.endedAt).toLocaleDateString(undefined,{month:"short",day:"numeric"})}`: "Make a little time to learn";
  return <section className="focus-card fieldnotes-focus">
    <div className="continue-feature">
      <div className="continue-copy"><p className="eyebrow">{continuing?"CONTINUE":"YOUR NEXT SESSION"}{topicName&&subjectName?` · ${subjectName}`:""}</p>
      <h2>{topicName||subjectName||"Ready to study?"}</h2>
      <p className="muted">{active.length?`${detail} · ${mode==="interval"?target+" min focus":"Stopwatch"}`:"Add or unarchive a subject to begin."}</p>
      {active.length>0&&<button type="button" className="primary-button static" disabled={!valid} onClick={()=>onStart(subject,topic||undefined,mode,target,rest)}>{continuing?"Continue studying":"Begin studying"} <span aria-hidden="true">→</span></button>}
      </div>
      <svg className="fieldnote-orbits" viewBox="0 0 360 360" fill="none" aria-hidden="true"><g stroke="currentColor"><circle cx="180" cy="180" r="40"/><circle cx="180" cy="180" r="72"/><circle cx="180" cy="180" r="105"/><circle cx="180" cy="180" r="138"/><circle cx="180" cy="180" r="170"/><path d="M10 180h340M180 10v340M60 60l240 240M60 300 300 60"/></g><g fill="currentColor"><circle cx="180" cy="180" r="4"/><circle cx="252" cy="180" r="4"/><circle cx="105" cy="105" r="4"/></g></svg>
    </div>
    {active.length>0&&<div className="focus-config"><button type="button" className="text-action" aria-expanded={configure} onClick={()=>setConfigure(!configure)}>{configure?"Hide session options":"Configure session"} <span aria-hidden="true">{configure?"−":"+"}</span></button>
      {configure&&<form className="settings-form" onSubmit={e => {e.preventDefault(); if (valid) onStart(subject,topic || undefined,mode,target,rest);}}>
        <label className="stacked">Focus subject<select value={subject} onChange={e => {setPreferred(e.target.value);setTopicChoice("");}}>{active.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label className="stacked">Topic (optional)<select value={topic} onChange={e => setTopicChoice(e.target.value)}><option value="">General study</option>{topics.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        <label className="stacked">Timer mode<select value={mode} onChange={e => setMode(e.target.value as FocusDraft["mode"])}><option value="stopwatch">Stopwatch · work at your pace</option><option value="interval">Pomodoro · plan breaks</option></select></label>
        {mode === "interval" && <div className="field-grid">
          <label className="stacked">Focus minutes<input type="number" min={1} max={240} value={target} onChange={e => setTarget(Number(e.target.value))} /></label>
          <label className="stacked">Break minutes<input type="number" min={1} max={120} value={rest} onChange={e => setRest(Number(e.target.value))} /></label>
        </div>}
        <button className="primary-button static" disabled={!valid} type="submit">Start focus timer</button>
        <p className="muted">Pause whenever you need to. These timers track time, not knowledge.</p>
      </form>}
    </div>}
  </section>;
}
