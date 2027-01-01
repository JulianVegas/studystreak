import { useState } from "react";
import { addDays, addWeeks, endOfWeek, format, startOfWeek, isSameDay } from "date-fns";
import type { Session, StudySettings, Subject } from "../types";
import { sessionsInWeek } from "../dashboard";
import { weeklyTarget } from "../weekly";

interface WeekViewProps {
  sessions: Session[];
  subjects: Subject[];
  settings: StudySettings;
  now:Date;
}

export function WeekView({ sessions, subjects, settings, now }: WeekViewProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const referenceDate = addWeeks(now, weekOffset);

  const weekSessions = sessionsInWeek(sessions,referenceDate,now);

  const totalMinutes = weekSessions.reduce(
    (sum, session) => sum + session.durationMinutes,
    0,
  );

  const minutesBySubject = subjects.map((subject) => {
    const minutes = weekSessions
      .filter((session) => session.subjectId === subject.id)
      .reduce((sum, session) => sum + session.durationMinutes, 0);
    return { subject, minutes };
  });

  const weekStart = startOfWeek(referenceDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(referenceDate, { weekStartsOn: 1 });

  const days=Array.from({length:7},(_,i)=>{const date=addDays(weekStart,i);return {date,minutes:weekSessions.filter(s=>isSameDay(new Date(s.endedAt),date)).reduce((sum,s)=>sum+s.durationMinutes,0)};});
  const chartMax=Math.max(1,settings.dailyTargetMinutes,...days.map(d=>d.minutes));
  return (
    <section className="card week-studio">
      <div className="week-view-header">
        <div>
          <h2>This week</h2>
          <p className="muted">
            {format(weekStart, "MMM d")} - {format(weekEnd, "MMM d")}
          </p>
        </div>
        <div className="week-controls">
          <button type="button" onClick={() => setWeekOffset((x) => x - 1)}>
            Previous week
          </button>
          <button
            type="button"
            disabled={weekOffset >= 0}
            onClick={() => setWeekOffset((x) => x + 1)}
          >
            Next week
          </button>
        </div>
      </div>
      <div className="week-total"><span>Total</span><strong>{Math.round(totalMinutes*100)/100}<small> min</small></strong></div>
      <p className="muted">
        Weekly target: {weeklyTarget(settings)} min
      </p>
      <progress value={Math.min(totalMinutes, weeklyTarget(settings))} max={weeklyTarget(settings)} aria-label="Weekly goal progress" className="weekly-progress" />
      <p className="muted">{totalMinutes >= weeklyTarget(settings) ? "Weekly goal reached." : `${Math.round((weeklyTarget(settings)-totalMinutes)*100)/100} min remaining in your flexible weekly goal.`}</p>
      <h3>Daily study</h3>
      <div className="week-chart" role="img" aria-label={days.map(d=>format(d.date,"EEE")+": "+Math.round(d.minutes*100)/100+" minutes").join("; ")}>{days.map(d=><div className="week-chart-day" key={d.date.toISOString()}><span className="week-chart-value">{Math.round(d.minutes*100)/100}m</span><div className="week-chart-track"><span style={{height:(d.minutes/chartMax*100)+"%"}} className="week-chart-fill"/></div><span>{format(d.date,"EEE")}</span><small>{format(d.date,"d")}</small></div>)}</div>
      <h3>By subject</h3>
      <ul className="subject-list week-subjects">
        {minutesBySubject.map(({ subject, minutes }) => (
          <li key={subject.id}>
            <span>{subject.name}</span>
            <strong>{Math.round(minutes*100)/100} min</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
