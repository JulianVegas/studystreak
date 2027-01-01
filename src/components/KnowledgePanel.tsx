import { useState } from "react";
import type { AppState, RecallRating } from "../types";
import { knowledgeSnapshot, type TopicStatus } from "../knowledge";
const labels:Record<TopicStatus,string>={
  "no-prompts":"No prompts",
  unattempted:"Not yet attempted",
  "needs-practice":"Needs practice",
  "partial-coverage":"Partially sampled",
  "self-rated-recalled":"Latest recalls self-rated accurate",
};
const ratingLabels:Record<RecallRating,string>={again:"Couldn't recall",partial:"Partly correct",recalled:"Self-rated accurate"};
const fmt=(n:number)=>n>0&&n<0.1?"<0.1":Number.isInteger(n)?String(n):n.toFixed(1);
function shortDate(day:string){return new Date(day+"T00:00:00Z").toLocaleDateString(undefined,{month:"short",day:"numeric",timeZone:"UTC"});}
type TopicView=ReturnType<typeof knowledgeSnapshot>["topics"][number];

function TopicCard({entry,onPractice}:{entry:TopicView;onPractice:(id:string)=>void}) {
  const [expanded,setExpanded]=useState(false);
  return <article className={`knowledge-topic knowledge-${entry.status}`}>
    <h4>{entry.topic.name}</h4>
    <p className="knowledge-status">{labels[entry.status]}</p>
    <div className="knowledge-segments" role="img" aria-label={`${entry.attempted} of ${entry.total} prompts attempted; ${entry.latest.recalled} latest accurate, ${entry.latest.partial} partial, ${entry.latest.again} unable to recall`}>
      {entry.total===0?<span className="knowledge-segment empty" style={{flex:1}}/>:
      ([["recalled",entry.latest.recalled],["partial",entry.latest.partial],["again",entry.latest.again],["empty",entry.total-entry.attempted]] as const).filter(([,n])=>n>0).map(([kind,n])=><span key={kind} className={`knowledge-segment ${kind}`} style={{flex:n}}/>)}
    </div>
    <p><strong>{entry.attempted}/{entry.total}</strong> prompts attempted · <strong>{entry.due}</strong> due</p>
    <small>{fmt(entry.minutes)} topic-linked minutes in selected period</small>
    <small>{entry.delayed? `${entry.delayedRecalled}/${entry.delayed} scheduled later-day attempts self-rated accurate`:"No scheduled later-day evidence yet."}</small>
    <div className="knowledge-actions">
      <button type="button" onClick={()=>onPractice(entry.topic.id)}>{entry.total?"Practice topic":"Create prompt"}</button>
      {entry.total>0&&<button type="button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?"Hide evidence":"View evidence"}</button>}
    </div>
    {expanded&&<ul className="knowledge-evidence">{entry.evidence.map(e=><li key={e.prompt.id}><strong>{e.prompt.question}</strong><small>{e.latest?`${ratingLabels[e.latest.rating]} · ${e.latest.reviewedOn}`:"No attempt on current revision"} · {e.due?"Review due":"Next "+e.prompt.dueOn}</small><small>{e.attempts} current-revision attempts; {e.delayed} scheduled later-day attempts</small></li>)}</ul>}
  </article>;
}

export default function KnowledgePanel({state,now,onCourses,onPractice}:{state:AppState;now:Date;onCourses:()=>void;onPractice:(topicId:string)=>void}) {
  const [period,setPeriod]=useState<7|30>(7);
  const [filter,setFilter]=useState<"all"|"due"|"gaps">("all");
  const snapshot=knowledgeSnapshot(state,now,period);
  const max=Math.max(1,...snapshot.days.map(d=>d.minutes));
  const attempts=Object.values(snapshot.ratings).reduce((n,v)=>n+v,0);
  return <div className="knowledge-workspace">
    <section className="card knowledge-overview">
      <p className="eyebrow">KNOWLEDGE MAP</p><h2>See what you've practiced</h2>
      <p className="muted">Topic coverage and self-rated recall results, not a prediction of mastery or an exam grade. Evidence uses only current, active question revisions, across all recorded days.</p>
      <div className="review-stat-grid">
        <div><strong>{snapshot.coveredTopics}/{snapshot.totalTopics}</strong><span>Topics with attempts</span></div>
        <div><strong>{snapshot.attemptedPrompts}/{snapshot.totalPrompts}</strong><span>Prompts attempted</span></div>
        <div><strong>{snapshot.due}</strong><span>Prompts due</span></div>
      </div>
      <p>{snapshot.delayed?`${snapshot.delayedRecalled} of ${snapshot.delayed} scheduled later-day attempts were self-rated accurate.`:"No scheduled later-day recall results yet."}</p>
    </section>
    <section className="card">
      <div className="knowledge-title"><h2>Study activity</h2><label>Period <select value={period} onChange={e=>setPeriod(e.target.value==="30"?30:7)}><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></label></div>
      <p className="muted">Time is all logged study, including archived subjects. Recall counts include only current active prompt revisions within this period. They measure different things.</p>
      <div className="review-stat-grid"><div><strong>{fmt(snapshot.studyMinutes)}</strong><span>Study minutes</span></div><div><strong>{attempts}</strong><span>Recall attempts</span></div><div><strong>{snapshot.ratings.recalled}/{attempts}</strong><span>Self-rated accurate</span></div></div>
      <p className="muted">{fmt(snapshot.unassignedMinutes)} minutes have no topic assigned.</p>
      {snapshot.studyMinutes===0?<div className="chart-empty"><span aria-hidden="true">▥</span><strong>Your activity will appear here</strong><small>Log a study session to start your chart.</small></div>:<div className="knowledge-chart" role="img" aria-label={`Daily logged study minutes from ${snapshot.start} to ${snapshot.today}`}>
        {snapshot.days.map(d=><div className="knowledge-chart-col" key={d.date} title={`${d.date}: ${fmt(d.minutes)} min`}><span style={{height:`${d.minutes/max*100}%`}} className="knowledge-chart-bar"/></div>)}
      </div>}
      <div className="knowledge-axis"><span>{shortDate(snapshot.start)}</span><span>{shortDate(snapshot.today)}</span></div>
      <details><summary>Daily activity details</summary><div className="knowledge-table-wrap"><table className="knowledge-table"><thead><tr><th>Date</th><th>Minutes</th><th>Accurate*</th><th>Partial*</th><th>Unable*</th></tr></thead><tbody>{snapshot.days.map(d=><tr key={d.date}><th scope="row">{shortDate(d.date)}</th><td>{fmt(d.minutes)}</td><td>{d.ratings.recalled}</td><td>{d.ratings.partial}</td><td>{d.ratings.again}</td></tr>)}</tbody></table></div><small>*Self-rated, not graded.</small></details>
    </section>
    <section className="card">
      <div className="knowledge-title"><h2>Course map</h2><label>Show <select value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}><option value="all">All topics</option><option value="due">Reviews due</option><option value="gaps">Practice gaps</option></select></label></div>
      <p className="muted">Each bar represents the latest result per active prompt (not a fraction of the entire syllabus). Due dates are independent of recall status.</p>
      <div className="knowledge-legend"><span><i className="knowledge-segment recalled"/>Accurate*</span><span><i className="knowledge-segment partial"/>Partial*</span><span><i className="knowledge-segment again"/>Unable*</span><span><i className="knowledge-segment empty"/>Not attempted</span></div>
      <small>*Student-reported results.</small>
      {!snapshot.totalTopics&&<p>Add topics in Subjects to start building the map.</p>}
      <button type="button" onClick={onCourses}>Manage courses and topics</button>
      {snapshot.courses.map(c=>{
        const shown=c.topics.filter(t=>filter==="all"||(filter==="due"?t.due>0:t.status!=="self-rated-recalled"));
        return <section className="knowledge-course" key={c.subject.id}><h3>{c.subject.name}{c.subject.term&&<small> · {c.subject.term}</small>}</h3>
          {shown.length?<div className="knowledge-grid">{shown.map(t=><TopicCard key={t.topic.id} entry={t} onPractice={onPractice}/>)}</div>:<p className="muted">{c.topics.length?"No topics match this filter.":"No topics yet."}</p>}
        </section>;
      })}
    </section>
  </div>;
}
