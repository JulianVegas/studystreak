import React from "react";
import type { Session, StudySettings, Subject } from "../types";
import { isToday } from "../dateUtils";

interface TodaySummaryProps {
  sessions: Session[];
  subjects: Subject[];
  settings: StudySettings;
}

export function TodaySummary({
  sessions,
  subjects,
  settings,
}: TodaySummaryProps) {
  const { totalMinutes, minutesBySubject } = React.useMemo(() => {
    const todaySessions = sessions.filter((session) =>
      isToday(new Date(session.startedAt)),
    );
    const total = todaySessions.reduce(
      (sum, session) => sum + session.durationMinutes,
      0,
    );
    const perSubject = subjects.map((subject) => {
      const minutes = todaySessions
        .filter((session) => session.subjectId === subject.id)
        .reduce((sum, session) => sum + session.durationMinutes, 0);
      return { subject, minutes };
    });
    return { totalMinutes: total, minutesBySubject: perSubject };
  }, [sessions, subjects]);

  return (
    <section className="card">
      <h2>Today</h2>
      <p className="muted">
        Daily target: {settings.dailyTargetMinutes} min
      </p>
      {totalMinutes > 0 ? (
        <p>Total: {totalMinutes} min today</p>
      ) : (
        <p>No study logged yet</p>
      )}
      <ul className="subject-list">
        {minutesBySubject.map(({ subject, minutes }) => (
          <li key={subject.id}>
            <span>{subject.name}</span>
            <strong>{minutes} min</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
