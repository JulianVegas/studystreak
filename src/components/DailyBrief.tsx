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

export default function DailyBrief({state,now,currentStreak,longestStreak,onNavigate}:{state:AppState;now:Date;currentStreak:number;longestStreak:number;onNavigate:(v:MainView)=>void}) {
  const summary=dashboardSummary(state,now),due=duePrompts(state,localDay(now)),plan=planWeek(state,now);
  const deadline=plan.overdue[0]??plan.upcoming[0];
  return <section className="daily-brief">
    <div className="brief-heading">
      <div><p className="eyebrow">{now.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"})}</p>
        <h2>{summary.rest?"Make today a rest day.":"Make time for what matters."}</h2>
        <p>{summary.rest?"Your study plan includes time to rest. Practice is optional.":"Choose a task, practice what you've learned, and leave room for breaks."}</p>
      </div>
      <div className="brief-mark" aria-hidden="true"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="48" fill="none" stroke="currentColor" strokeWidth="1.5"/><circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" strokeDasharray="3 8" strokeWidth="1.5"/><path d="m41 61 13 13 25-30" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
    </div>
    <div className="brief-side"><div className="brief-metrics">
      <div><small>Today · logged study</small><strong>{duration(summary.todayMinutes)}</strong><span>{summary.todaySessions} completed {summary.todaySessions===1?"session":"sessions"}</span></div>
      <button className="brief-metric-action" type="button" onClick={()=>onNavigate("review")}><small>Recall queue</small><strong>{due.length}</strong><span>{due.length?"Prompts ready to practice":"No prompts due"} <span aria-hidden="true">↗</span></span></button>
      <button className="brief-metric-action" type="button" onClick={()=>onNavigate("planner")}><small>Deadlines · next 7 days</small><strong>{plan.upcoming.length}</strong><span>{plan.overdue.length?`${plan.overdue.length} past deadline`:"View your planner"} <span aria-hidden="true">↗</span></span></button>
    </div>
    <div className="brief-week"><div><strong>Weekly study goal</strong><span>{duration(summary.weekMinutes)} of {duration(summary.target)}</span></div><progress className="weekly-progress" max={summary.target} value={Math.min(summary.weekMinutes,summary.target)} aria-label="Weekly study goal progress"/><small>{summary.weekMinutes>=summary.target?"Your chosen weekly goal is reached.":`${duration(summary.target-summary.weekMinutes)} remaining in your flexible goal.`}</small></div><TodaySummary part="streak" sessions={state.sessions} subjects={state.subjects} settings={state.settings} now={now} currentStreak={currentStreak} longestStreak={longestStreak}/></div>
    {deadline&&<div className="brief-deadline"><span className="label">{plan.overdue.length?"PAST DEADLINE":"NEXT DEADLINE"}</span><strong>{deadline.title}</strong><span>{deadline.dueOn}</span><button type="button" onClick={()=>onNavigate("planner")}>View plan</button></div>}
  </section>;
}
