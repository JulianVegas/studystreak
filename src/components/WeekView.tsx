import { useState } from "react";
import { addWeeks, endOfWeek, format, startOfWeek } from "date-fns";
import type { Session, StudySettings, Subject } from "../types";
import { isInWeek } from "../dateUtils";
import { weeklyTarget } from "../weekly";

interface WeekViewProps {
  sessions: Session[];
  subjects: Subject[];
  settings: StudySettings;
}

export function WeekView({ sessions, subjects, settings }: WeekViewProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const referenceDate = addWeeks(new Date(), weekOffset);

  const weekSessions = sessions.filter((session) =>
    isInWeek(new Date(session.startedAt), referenceDate),
  );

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

  return (
    <section className="card">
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
      <p>Total: {Math.round(totalMinutes*100)/100} min</p>
      <p className="muted">
        Weekly target: {weeklyTarget(settings)} min
      </p>
      <progress value={Math.min(totalMinutes, weeklyTarget(settings))} max={weeklyTarget(settings)} aria-label="Weekly goal progress" className="weekly-progress" />
      <p className="muted">{totalMinutes >= weeklyTarget(settings) ? "Weekly goal reached." : `${Math.round((weeklyTarget(settings)-totalMinutes)*100)/100} min remaining in your flexible weekly goal.`}</p>
      <ul className="subject-list">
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
