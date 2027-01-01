import { useEffect, useState } from "react";
import type { AppState, FocusDraft } from "../types";
import { focusElapsed } from "../focus";

function clock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
}

interface Props {
  state: AppState;
  onStart: (subject: string, topic: string | undefined, mode: FocusDraft["mode"], target: number, rest: number) => void;
  onPause: () => void;
  onResume: () => void;
  onFinish: (takeBreak: boolean) => void;
  onNote: (note: string) => void;
  onDiscard: () => void;
  onEndBreak: () => void;
}

export default function FocusPanel({ state, onStart, onPause, onResume, onFinish, onNote, onDiscard, onEndBreak }: Props) {
  const active = state.subjects.filter(s => !s.archived);
  const [preferred, setPreferred] = useState("");
  const subject = active.some(s => s.id === preferred) ? preferred : active[0]?.id ?? "";
  const [topicChoice, setTopicChoice] = useState("");
  const topics = (state.topics ?? []).filter(t => t.subjectId === subject);
  const topic = topics.some(t => t.id === topicChoice) ? topicChoice : "";
  const [mode, setMode] = useState<FocusDraft["mode"]>("stopwatch");
  const [target, setTarget] = useState(25);
  const [rest, setRest] = useState(5);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, []);
  const draft = state.focus;
  if (draft) {
    const elapsed = focusElapsed(draft, now);
    const remaining = draft.mode === "interval" ? Math.max(0, (draft.targetMinutes ?? 0) * 60_000 - elapsed) : null;
    const complete = remaining === 0;
    const name = state.subjects.find(s => s.id === draft.subjectId)?.name ?? "Subject";
    const topicName = state.topics?.find(t => t.id === draft.topicId)?.name;
    return <section className="card focus-card focus-running">
      <div className="focus-stage"><div className="focus-session-meta"><p className="eyebrow">CURRENT FOCUS · {draft.mode==="interval"?"POMODORO":"STOPWATCH"}</p>
      <h2>{name}{topicName ? ` · ${topicName}` : ""}</h2></div>
      <div className="focus-dial"><svg viewBox="0 0 260 260" aria-hidden="true"><circle className="dial-track" cx="130" cy="130" r="122"/><circle className="dial-progress" cx="130" cy="130" r="122" pathLength="100" strokeDasharray="100" strokeDashoffset={remaining===null?0:Math.max(0,100*(1-remaining/((draft.targetMinutes??1)*60000)))}/></svg><div className="focus-dial-copy"><small>{remaining===null?"ELAPSED":"TIME REMAINING"}</small><p className="focus-clock" aria-label={remaining === null ? "Elapsed time" : "Time remaining"}>{clock(remaining ?? elapsed)}</p><span>{complete?"Complete":draft.runningSince?"Focusing":"Paused"}</span></div></div>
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
      <label className="stacked">Session notes (optional)<textarea value={draft.note ?? ""} onChange={e => onNote(e.target.value)} rows={2} /></label>
    </section>;
  }
  if (state.breakUntil && Date.parse(state.breakUntil) > now) {
    return <section className="card focus-card"><p className="eyebrow">REST</p><h2>Take a break</h2>
      <p className="focus-clock">{clock(Date.parse(state.breakUntil) - now)}</p><p>Break time is not counted as study.</p>
      <button type="button" onClick={onEndBreak}>End break</button></section>;
  }
  const valid = !!subject && (mode === "stopwatch" || Number.isInteger(target) && target >= 1 && target <= 240 && Number.isInteger(rest) && rest >= 1 && rest <= 120);
  return <section className="card focus-card">
    <div className="focus-heading"><div><p className="eyebrow">YOUR STUDY SESSION</p><h2>Ready to focus?</h2></div><div className="timer-glyph" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none"><circle cx="24" cy="26" r="15" stroke="currentColor" strokeWidth="2"/><path d="M24 17v9l6 4M20 6h8M24 6v5M34 12l4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg></div></div>
    {!active.length ? <p className="muted">Add or unarchive a subject to begin.</p> :
      <form className="settings-form" onSubmit={e => {e.preventDefault(); if (valid) onStart(subject,topic || undefined,mode,target,rest);}}>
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
  </section>;
}
