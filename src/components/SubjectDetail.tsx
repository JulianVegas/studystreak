import { useMemo } from "react";
import { format } from "date-fns";
import type { Session, Subject } from "../types";
import { isInWeek } from "../dateUtils";

interface SubjectDetailProps {
  subject: Subject | null;
  sessions: Session[];
}

export default function SubjectDetail({ subject, sessions }: SubjectDetailProps) {
  const subjectSessions = useMemo(() => {
    if (!subject) return [];
    return sessions
      .filter((session) => session.subjectId === subject.id)
      .sort(
        (a, b) =>
          new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
      );
  }, [subject, sessions]);

  if (!subject) {
    return <p className="muted">Select a subject to see details.</p>;
  }

  const referenceDate = new Date();
  const stats = subjectSessions.reduce(
    (acc, session) => {
      acc.allTime += session.durationMinutes;
      if (isInWeek(new Date(session.startedAt), referenceDate)) {
        acc.thisWeek += session.durationMinutes;
      }
      return acc;
    },
    { allTime: 0, thisWeek: 0 },
  );

  const totalSessions = subjectSessions.length;
  const lastStudied = subjectSessions[0]
    ? format(new Date(subjectSessions[0].startedAt), "dd MMM yyyy, HH:mm")
    : "Never";

  const recentSessions = subjectSessions.slice(0, 20);

  return (
    <div>
      <h2 className="subject-detail-title">Details for {subject.name}</h2>
      <p className="subject-detail-subtitle">
        Weekly and all-time stats for this subject.
      </p>
      <div className="subject-detail-stats subject-detail-stats--inline">
        <div className="subject-detail-stat">
          <div className="stat-value">{Math.round(stats.thisWeek*100)/100} min</div>
          <div className="stat-label">This week</div>
        </div>
        <div className="subject-detail-stat">
          <div className="stat-value">{Math.round(stats.allTime*100)/100} min</div>
          <div className="stat-label">All time</div>
        </div>
        <div className="subject-detail-stat">
          <div className="stat-value">{totalSessions}</div>
          <div className="stat-label">Sessions</div>
        </div>
        <div className="subject-detail-stat">
          <div className="stat-value">{lastStudied}</div>
          <div className="stat-label">Last studied</div>
        </div>
      </div>

      <h3 className="subject-detail-subheading">Recent sessions</h3>
      {recentSessions.length === 0 ? (
        <p className="subject-detail-empty">No sessions logged yet.</p>
      ) : (
        <ul className="subject-detail-session-list">
          {recentSessions.map((session) => (
            <li key={session.id} className="subject-detail-session">
              <div className="session-main">
                {format(new Date(session.startedAt), "dd MMM yyyy, HH:mm")}
              </div>
              <div className="session-meta">
                Duration: {session.durationMinutes} min
                {session.note ? ` · ${session.note}` : ""}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
