import React, { useState } from "react";
import type { Subject, Topic } from "../types";

interface StartSessionModalProps {
  onClose: () => void;
  subjects: Subject[];
  topics: Topic[];
  onSaveSession: (subjectId: string, durationMinutes: number, note?: string, newSubjectName?: string, topicId?: string) => void;
}

export function StartSessionModal({
  onClose,
  subjects,
  topics,
  onSaveSession,
}: StartSessionModalProps) {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    () => subjects[0]?.id ?? "new",
  );
  const [topicId, setTopicId] = useState("");
  const availableTopics = topics.filter(t => t.subjectId === selectedSubjectId);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [note, setNote] = useState("");

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedSubjectId || !Number.isFinite(durationMinutes) || durationMinutes <= 0) return;
    if (selectedSubjectId === "new" && !newSubjectName.trim()) return;
    onSaveSession(selectedSubjectId, durationMinutes, note.trim() || undefined, newSubjectName.trim(), availableTopics.some(t => t.id === topicId) ? topicId : undefined);
  };

  return (
    <div className="modal-overlay">
      <div className="modal" role="dialog" aria-modal="true">
        <h3>Log a completed study session</h3>
        <form onSubmit={handleSave} className="modal-form">
          <label>
            Subject
            <select
              value={selectedSubjectId}
              onChange={(event) => {setSelectedSubjectId(event.target.value);setTopicId("");}}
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
          {availableTopics.length > 0 && <label>Topic (optional)<select value={topicId} onChange={e=>setTopicId(e.target.value)}><option value="">General study</option>{availableTopics.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}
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
