import type { Session, StudySettings, Subject } from "../types";
import { sessionsToday } from "../dashboard";
import { isPlannedRestDay } from "../weekly";

interface TodaySummaryProps {
  sessions: Session[];
  subjects: Subject[];
  settings: StudySettings;
  now:Date;
  part?:"activity"|"streak";
  currentStreak:number;
  longestStreak:number;
}

export function TodaySummary({sessions,subjects,settings,now,currentStreak,longestStreak,part}:TodaySummaryProps) {
  const today=sessionsToday(sessions,now);
  const total=today.reduce((n,s)=>n+s.durationMinutes,0);
  const bySubject=subjects.map(subject=>({subject,minutes:today.filter(s=>s.subjectId===subject.id).reduce((n,s)=>n+s.durationMinutes,0)})).filter(x=>x.minutes>0);
  return <>
    {part!=="streak"&&<section className="card today-summary">
      <p className="eyebrow">STUDY LOG</p><h2>Today's activity</h2>
      <p className="muted">{isPlannedRestDay(settings,now)?"No study required today":`Daily target: ${settings.dailyTargetMinutes} min`}</p>
      {total>0?<><p className="metric-large">{Math.round(total*100)/100}<small> min</small></p><ul className="subject-list">{bySubject.map(({subject,minutes})=><li key={subject.id}><span>{subject.name}</span><strong>{Math.round(minutes*100)/100} min</strong></li>)}</ul></>:<div className="empty-activity"><span aria-hidden="true">◴</span><div><strong>A fresh start</strong><p>No study logged yet.</p></div></div>}
    </section>}
    {part!=="activity"&&<section className="card streak-card">
      <p className="eyebrow">PERSONAL MILESTONES</p><h2>Consistency</h2>
      <div className="streak-stats"><div><span className="label">Current streak</span><strong>{currentStreak} {currentStreak===1?"day":"days"}</strong></div><div><span className="label">Longest streak</span><strong>{longestStreak} {longestStreak===1?"day":"days"}</strong></div></div>
      <p className="muted">Streaks reflect the original daily start-date rule, not knowledge. Rest and missed days are normal; progress isn't lost.</p>
    </section>}
  </>;
}
