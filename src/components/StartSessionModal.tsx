import React, { useEffect, useState } from "react";
import type { Subject } from "../types";

interface StartSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  subjects: Subject[];
  onCreateSubject: (name: string) => string;
  onSaveSession: (subjectId: string, durationMinutes: number, note?: string) => void;
}

export function StartSessionModal({
  isOpen,
  onClose,
  subjects,
  onCreateSubject,
  onSaveSession,
}: StartSessionModalProps) {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    () => subjects[0]?.id ?? "new",
  );
  const [newSubjectName, setNewSubjectName] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!isOpen) {
      setSelectedSubjectId(subjects[0]?.id ?? "new");
      setNewSubjectName("");
      setDurationMinutes(30);
      setNote("");
    }
  }, [isOpen, subjects]);

  if (!isOpen) {
    return null;
  }

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    let subjectId = selectedSubjectId;

    if (subjectId === "new") {
      const name = newSubjectName.trim();
      if (!name) {
        return;
      }
      subjectId = onCreateSubject(name);
      setSelectedSubjectId(subjectId);
      setNewSubjectName("");
    }

    if (!subjectId || durationMinutes <= 0) {
      return;
    }

    onSaveSession(subjectId, durationMinutes, note.trim() || undefined);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal" role="dialog" aria-modal="true">
        <h3>Start a study session</h3>
        <form onSubmit={handleSave} className="modal-form">
          <label>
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
              <option value="new">+ New subject…</option>
            </select>
          </label>
          {selectedSubjectId === "new" && (
            <label>
              New subject name
              <input
                type="text"
                value={newSubjectName}
                onChange={(event) => setNewSubjectName(event.target.value)}
                placeholder="e.g. Biology"
              />
            </label>
          )}
          <div className="duration-control">
            <label>
              Duration (minutes)
              <input
                type="number"
                min={1}
                value={durationMinutes}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setDurationMinutes(Number.isNaN(value) ? 0 : value);
                }}
              />
            </label>
            <div className="preset-buttons">
              {[25, 50, 90].map((preset) => (
                <button
                  type="button"
                  key={preset}
                  className={preset === durationMinutes ? "preset active" : "preset"}
                  onClick={() => setDurationMinutes(preset)}
                >
                  {preset} min
                </button>
              ))}
            </div>
          </div>
          <label>
            Note
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Optional note"
              rows={3}
            />
          </label>
          <div className="modal-actions">
            <button type="button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit">Save session</button>
          </div>
        </form>
      </div>
    </div>
  );
}
