import React, { useState } from "react";
import type { Session, Subject } from "../types";

interface EditSessionModalProps {
  session: Session;
  subjects: Subject[];
  onClose: () => void;
  onSave: (
    sessionId: string,
    subjectId: string,
    durationMinutes: number,
    note?: string,
  ) => void;
}

export default function EditSessionModal({
  session,
  subjects,
  onClose,
  onSave,
}: EditSessionModalProps) {
  const [selectedSubjectId, setSelectedSubjectId] = useState(session.subjectId);
  const [durationMinutes, setDurationMinutes] = useState(session.durationMinutes);
  const [note, setNote] = useState(session.note ?? "");

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedSubjectId || durationMinutes <= 0) {
      return;
    }
    onSave(session.id, selectedSubjectId, durationMinutes, note.trim() || undefined);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal" role="dialog" aria-modal="true">
        <h3>Edit session</h3>
        <form className="modal-form" onSubmit={handleSave}>
          <label className="stacked">
            Subject
            <select
              value={selectedSubjectId}
              onChange={(event) => setSelectedSubjectId(event.target.value)}
            >
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>

          <label className="stacked">
            Duration (minutes)
            <input
              type="number"
              min={0.01}
              step="any"
              value={durationMinutes}
              onChange={(event) =>
                setDurationMinutes(Math.max(0, Number(event.target.value)))
              }
            />
          </label>

          <label className="stacked">
            Note
            <textarea
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Optional note"
            />
          </label>

          <div className="modal-actions">
            <button type="button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit">Save changes</button>
          </div>
        </form>
      </div>
    </div>
  );
}
