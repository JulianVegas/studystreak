import React from "react";
import { formatDistanceToNow, parseISO } from "date-fns";
import type { Session, Subject, Topic } from "../types";

interface RecentSessionsProps {
  sessions: Session[];
  subjects: Subject[];
  topics: Topic[];
  maxCount?: number;
  onEdit: (sessionId: string) => void;
  onDelete: (sessionId: string) => void;
}

export default function RecentSessions({
  sessions,
  subjects,
  topics,
  maxCount = 10,
  onEdit,
  onDelete,
}: RecentSessionsProps) {
  const subjectMap = React.useMemo(
    () =>
      subjects.reduce<Record<string, string>>((map, subject) => {
        map[subject.id] = subject.name;
        return map;
      }, {}),
    [subjects],
  );

  const sortedSessions = React.useMemo(
    () =>
      [...sessions]
        .sort(
          (a, b) =>
            new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
        )
        .slice(0, maxCount),
    [sessions, maxCount],
  );

  return (
    <section className="card recent-sessions-card">
      <h3>Recent sessions</h3>
      {sortedSessions.length === 0 ? (
        <p className="muted">No sessions logged yet.</p>
      ) : (
        <ul className="recent-sessions-list">
          {sortedSessions.map((session) => {
            const subjectName = subjectMap[session.subjectId] ?? "Unknown subject";
            const relativeTime = formatDistanceToNow(parseISO(session.startedAt), {
              addSuffix: true,
            });

            return (
              <li key={session.id}>
                <div>
                  <strong>{subjectName}</strong>
                  {session.topicId && <span className="muted"> · {topics.find(t=>t.id===session.topicId)?.name ?? "Topic"}</span>}
                  <p className="muted">
                    {session.durationMinutes} min · {relativeTime}
                  </p>
                </div>
                <div className="recent-session-actions">
                  <button type="button" onClick={() => onEdit(session.id)}>
                    Edit
                  </button>
                  <button type="button" onClick={() => onDelete(session.id)}>
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
