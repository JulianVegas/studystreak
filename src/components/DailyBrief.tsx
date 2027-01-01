import type { ReactNode } from "react";
import type { AppState } from "../types";
import { dashboardSummary } from "../dashboard";
import { duePrompts, localDay } from "../review";
import { planWeek } from "../planner";
import { TodaySummary } from "./TodaySummary";
import type { MainView } from "./WorkspaceNav";

const duration=(n:number)=>{
  if(n===0)return "0 min";
  if(n<1)return "<1 min";
  const rounded=Math.round(n),hours=Math.floor(rounded/60),rest=rounded%60;
  return hours?`${hours}h${rest?` ${rest}m`:""}`:`${rounded} min`;
};
export default function DailyBrief({state,now,currentStreak,longestStreak,onNavigate,focus}:{state:AppState;now:Date;currentStreak:number;longestStreak:number;onNavigate:(v:MainView)=>void;focus:ReactNode}) {
  const summary=dashboardSummary(state,now),due=duePrompts(state,localDay(now)),plan=planWeek(state,now);
  const deadlines=[...plan.overdue,...plan.upcoming,...plan.later].slice(0,3);
  return <div className="fieldnotes-desk">
    <div className="desk-main">
      {focus}
      <section className="recall-line" aria-labelledby="recall-heading">
        <div className="recall-icon" aria-hidden="true"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10a8 8 0 1 1 1 7m-1-7V4m0 6h6M12 8v5l3 2"/></svg></div>
        <div><h3 id="recall-heading">{due.length?"Ready for review":"Recall practice"}</h3><p className="muted">{due.length?`${due.length} ${due.length===1?"question":"questions"} ready to practice`:"No questions due today. Review at your own pace."}</p></div>
        <button className="text-action" type="button" onClick={()=>onNavigate("review")}>{due.length?"Practice recall":"Open review"} <span aria-hidden="true">→</span></button>
      </section>
      <details className="desk-log"><summary>Today's activity and personal milestones <span>{duration(summary.todayMinutes)} logged</span></summary>
        <TodaySummary sessions={state.sessions} subjects={state.subjects} settings={state.settings} now={now} currentStreak={currentStreak} longestStreak={longestStreak}/>
      </details>
    </div>
    <aside className="desk-aside" aria-label="Upcoming commitments and weekly goal">
      <p className="eyebrow">YOUR UPCOMING COMMITMENTS</p><h2>Coming up</h2>
      {deadlines.length?<ul className="desk-deadlines">{deadlines.map(a=>{
        const date=new Date(a.dueOn+"T00:00:00");
        return <li key={a.id}><div className="desk-date"><strong>{date.getDate()}</strong><small>{date.toLocaleDateString(undefined,{month:"short"})}</small></div><div><h3>{a.title}</h3><p className="muted">{state.subjects.find(s=>s.id===a.subjectId)?.name} · {a.dueOn<plan.today?"Past deadline":a.dueOn===plan.today?"Due today":`Due ${date.toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"})}`}</p></div></li>;
      })}</ul>:<p className="desk-empty muted">No deadlines on your desk yet. Add an assessment whenever you're ready.</p>}
      <button className="text-action" type="button" onClick={()=>onNavigate("planner")}>Open planner <span aria-hidden="true">→</span></button>
      <section className="desk-rhythm">
        <p className="eyebrow">YOUR RHYTHM</p>
        <p>{duration(summary.weekMinutes)} of {duration(summary.target)} this week</p>
        <progress className="weekly-progress" max={summary.target} value={Math.min(summary.weekMinutes,summary.target)} aria-label="Weekly study goal progress"/>
        <p className="muted">{summary.rest?"Today is a planned rest day.":summary.weekMinutes>=summary.target?"Your chosen weekly goal is reached.":"A flexible goal, not a deadline."}</p>
        <button className="text-action" type="button" onClick={()=>onNavigate("week")}>View progress <span aria-hidden="true">→</span></button>
      </section>
    </aside>
  </div>;
}
