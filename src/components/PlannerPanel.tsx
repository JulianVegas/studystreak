import { useState } from "react";
import type { AppState, Assessment } from "../types";
import { localDay } from "../review";
import { planWeek, saveAssessment, setAssessmentDone, removeAssessment } from "../planner";

const displayDate=(day:string)=>new Date(day+"T00:00:00Z").toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric",timeZone:"UTC"});
const minutes=(n:number)=>n<60?`${n} min`:`${Math.floor(n/60)}h${n%60?` ${n%60}m`:""}`;

function AssessmentForm({state,now,entry,onChange,onClose}:{state:AppState;now:Date;entry?:Assessment;onChange:(s:AppState)=>void;onClose:()=>void}) {
  const subjects=state.subjects.filter(s=>!s.archived || s.id===entry?.subjectId);
  const [subjectId,setSubjectId]=useState(entry?.subjectId ?? subjects[0]?.id ?? "");
  const [title,setTitle]=useState(entry?.title ?? "");
  const [dueOn,setDueOn]=useState(entry?.dueOn ?? localDay(now));
  const [estimate,setEstimate]=useState(entry?.remainingMinutes?.toString() ?? "");
  const [notes,setNotes]=useState(entry?.notes ?? "");
  const [error,setError]=useState("");
  return <form className="stacked assessment-form" onSubmit={event=>{
    event.preventDefault();
    const next=saveAssessment(state,{subjectId,title,dueOn,remainingMinutes:estimate.trim()?Number(estimate):undefined,notes},entry?.id);
    if(next===state){setError("Check the subject, title, date and remaining time.");return;}
    onChange(next);onClose();
  }}>
    <h3>{entry?"Edit assessment":"New assessment"}</h3>
    <label>Assessment subject<select value={subjectId} onChange={e=>setSubjectId(e.target.value)} required>{subjects.map(s=><option key={s.id} value={s.id}>{s.name}{s.archived?" (archived)":""}</option>)}</select></label>
    <label>Assessment title<input value={title} onChange={e=>setTitle(e.target.value)} required placeholder="e.g. Astrobiology research report" /></label>
    <div className="field-grid planner-fields">
      <label>Due date<input type="date" value={dueOn} onChange={e=>setDueOn(e.target.value)} required /></label>
      <label>Remaining minutes (optional)<input type="number" min="1" max="100000" step="1" value={estimate} onChange={e=>setEstimate(e.target.value)} placeholder="Unestimated" /></label>
    </div>
    <label>Assessment notes / next steps<textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={3}/></label>
    <p className="muted">Update the remaining estimate as you work. Logged study time never automatically marks a task complete.</p>
    {error && <p role="alert">{error}</p>}
    <div className="action-row"><button type="submit">{entry?"Save assessment":"Add assessment"}</button><button type="button" onClick={onClose}>Cancel</button></div>
  </form>;
}

export default function PlannerPanel({state,now,onChange,onCourses,onSettings}:{state:AppState;now:Date;onChange:(s:AppState)=>void;onCourses:()=>void;onSettings:()=>void}) {
  const [editing,setEditing]=useState<string|null>(null);
  const [deleting,setDeleting]=useState<string|null>(null);
  const [showHistory,setShowHistory]=useState(false);
  const plan=planWeek(state,now);
  const all=state.assessments ?? [];
  const active=state.subjects.filter(s=>!s.archived);
  const completed=all.filter(a=>a.done || !active.some(s=>s.id===a.subjectId));
  const name=(id:string)=>all.find(a=>a.id===id)?.title ?? "Assessment";
  const list=(items:Assessment[])=>items.length?<ul className="review-list assessment-list">{items.map(a=><li key={a.id}>
    <div className="library-entry"><strong>{a.title}</strong><small>{state.subjects.find(s=>s.id===a.subjectId)?.name} · Due {displayDate(a.dueOn)} · {a.done?"Completed":a.remainingMinutes===undefined?"Time not estimated":minutes(a.remainingMinutes)+" remaining"}</small>
      {a.notes&&<p className="review-text">{a.notes}</p>}
      {plan.unallocated.find(x=>x.id===a.id)&&<p className="planner-warning">{minutes(plan.unallocated.find(x=>x.id===a.id)!.minutes)} not allocated before deadline</p>}
      <div className="action-row">
        <button type="button" onClick={()=>onChange(setAssessmentDone(state,a.id,!a.done))}>{a.done?"Reopen":"Mark complete"}</button>
        <button type="button" onClick={()=>{setDeleting(null);setEditing(a.id);}}>Edit assessment</button>
        <button type="button" onClick={()=>setDeleting(a.id)}>Remove</button>
      </div>
      {deleting===a.id&&<div role="group" aria-label="Confirm assessment removal"><p>Remove this assessment and its notes? Study logs are unaffected.</p><button type="button" onClick={()=>{onChange(removeAssessment(state,a.id));setDeleting(null);if(editing===a.id)setEditing(null);}}>Confirm remove</button><button type="button" onClick={()=>setDeleting(null)}>Keep assessment</button></div>}
      {editing===a.id&&<AssessmentForm key={a.id} entry={a} state={state} now={now} onChange={onChange} onClose={()=>setEditing(null)}/>}
    </div>
  </li>)}</ul>:<p className="muted">None.</p>;
  return <div className="planner-workspace">
    <section className="card planner-overview">
      <div className="planner-top"><div><p className="eyebrow">THE WEEK AHEAD</p><h2>Make a plan you can sustain.</h2><p className="muted">Deadlines and a flexible study plan, in one place.</p></div>
      {active.length?<button type="button" className="primary-button static" aria-label="New assessment" onClick={()=>setEditing("new")}>＋ <span>New assessment</span></button>:<button type="button" onClick={onCourses}>Create a subject first</button>}</div>
      <div className="planner-stat-line"><div><strong>{plan.upcoming.length}</strong><span> due this week</span></div><div><strong>{plan.overdue.length}</strong><span> past deadline</span></div><div><strong>{minutes(plan.plannedMinutes)}</strong><span> suggested work</span></div></div>
      {editing==="new"&&<AssessmentForm state={state} now={now} onChange={onChange} onClose={()=>setEditing(null)}/>}
    </section>
    <div className="planner-split">
    <section className="card planner-agenda">
      <div className="planner-section-head"><h2>Next seven days</h2><button type="button" onClick={onSettings}>Adjust study target and rest days</button></div>
      <details className="planner-how"><summary>How the plan works</summary><p className="muted">A suggested workload, not a calendar booking. The weekly target is divided across planned study days, reduced by today's logged time. Work due within seven days is allocated earliest deadline first, keeping rest days free. No time is placed after a deadline.</p></details>
      {plan.unallocatedMinutes>0&&<p className="planner-warning" role="status">{minutes(plan.unallocatedMinutes)} cannot fit before the listed deadlines. Consider changing estimates, priorities or the study target.</p>}
      {plan.overdue.length>0&&<p className="planner-warning">Past-deadline tasks are not automatically scheduled. Review their dates or next steps.</p>}
      {plan.unknown.length>0&&<p className="muted">{plan.unknown.length} upcoming assessment(s) have no remaining-time estimate, so this workload is incomplete.</p>}
      <div className="planner-days agenda-days">
        {plan.days.map(d=><article key={d.date} className={`planner-day agenda-day${d.date===plan.today?" agenda-today":""}`}>
          <div className="agenda-date"><strong>{displayDate(d.date)}</strong>{d.date===plan.today&&<small>Today</small>}</div>
          <div className="agenda-work">
          {d.allocations.length>0?<ul>{d.allocations.map(a=><li key={a.id}>{name(a.id)} <strong>{minutes(a.minutes)}</strong></li>)}</ul>:<span className="muted">{d.rest?"Planned rest":"No assessment work scheduled"}</span>}
          </div>
          <div className="agenda-capacity">{d.rest?<small>Rest day</small>:<><small>{minutes(d.capacity-d.available)} / {minutes(d.capacity)}</small>{d.capacity>0&&<progress className="weekly-progress" max={d.capacity} value={d.capacity-d.available} aria-label={`Allocated workload for ${displayDate(d.date)}`}/>}</>}</div>
        </article>)}
      </div>
    </section>
    <section className="card planner-deadlines"><div className="planner-section-head"><h2>Deadlines</h2></div>
      {!plan.overdue.length&&!plan.upcoming.length&&!plan.later.length?<div className="empty-deadlines"><span aria-hidden="true">✓</span><h3>Nothing due yet</h3><p className="muted">Add your assessments when you know their due dates. Your week stays flexible.</p></div>:<>
      {plan.overdue.length>0&&<><h3>Past deadline</h3>{list(plan.overdue)}</>}
      {plan.upcoming.length>0&&<><h3>Due within seven days</h3>{list(plan.upcoming)}</>}
      {plan.later.length>0&&<><h3>Later deadlines</h3>{list(plan.later)}</>}</>}
      <button type="button" aria-expanded={showHistory} onClick={()=>setShowHistory(!showHistory)}>{showHistory?"Hide":"Show"} completed and archived ({completed.length})</button>{showHistory&&list(completed)}
    </section></div>
  </div>;
}
