import { useMemo, useState } from "react";
import type { Session, Subject } from "../types";
import { isInWeek } from "../dateUtils";

interface SubjectsOverviewProps {
  subjects: Subject[];
  sessions: Session[];
  onSelectSubject: (subjectId: string) => void;
  selectedSubjectId: string | null;
  onAddSubject:(name:string)=>void;
}

export default function SubjectsOverview({
  subjects,
  sessions,
  onSelectSubject,
  selectedSubjectId,onAddSubject,
}: SubjectsOverviewProps) {
  const [newSubject,setNewSubject]=useState("");
  const referenceDate = useMemo(() => new Date(), []);

  const statsBySubject = useMemo(() => {
    const stats: Record<string, { allTime: number; thisWeek: number }> = {};
    subjects.forEach((subject) => {
      stats[subject.id] = { allTime: 0, thisWeek: 0 };
    });

    sessions.forEach((session) => {
      const entry = stats[session.subjectId];
      if (!entry) return;
      entry.allTime += session.durationMinutes;
      if (isInWeek(new Date(session.startedAt), referenceDate)) {
        entry.thisWeek += session.durationMinutes;
      }
    });

    return stats;
  }, [subjects, sessions, referenceDate]);

  return (
    <div>
      <h3>Course library</h3>
      {subjects.length === 0 ? (
        <p className="muted">You don&apos;t have any active subjects yet.</p>
      ) : (
        <div className="subjects-overview">
          {subjects.map((subject) => {
            const stats = statsBySubject[subject.id] ?? { allTime: 0, thisWeek: 0 };
            const isSelected = subject.id === selectedSubjectId;
            return (
          <button
            type="button"
            key={subject.id}
            className={`subject-row ${isSelected ? "subject-row--active" : ""}`}
            aria-pressed={isSelected}
            onClick={() => onSelectSubject(subject.id)}
          >
            <div className="subject-row-name">{subject.name}</div>
            {subject.term && <div className="subject-row-meta">{subject.term}</div>}
            <div className="subject-row-meta">This week: {Math.round(stats.thisWeek*100)/100} min</div>
            <div className="subject-row-meta">All time: {Math.round(stats.allTime*100)/100} min</div>
          </button>
            );
          })}
        </div>
      )}
      <form className="settings-form add-course-form" onSubmit={e=>{e.preventDefault();if(newSubject.trim()){onAddSubject(newSubject.trim());setNewSubject("");}}}>
        <label className="stacked">New subject / course<input value={newSubject} onChange={e=>setNewSubject(e.target.value)} placeholder="e.g. Astrobiology" /></label>
        <button type="submit" disabled={!newSubject.trim()}>Add course</button>
      </form>
    </div>
  );
}
