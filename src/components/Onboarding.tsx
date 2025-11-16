import { useMemo, useState } from "react";

interface OnboardingProps {
  onComplete: (initialSubjects: string[], dailyTargetMinutes: number) => void;
}

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [whatStudying, setWhatStudying] = useState("");
  const [year, setYear] = useState("1");
  const [subjectInput, setSubjectInput] = useState("");
  const [subjects, setSubjects] = useState<string[]>([]);
  const [dailyGoal, setDailyGoal] = useState(120);

  const isValid = useMemo(
    () => subjects.length > 0 && dailyGoal > 0,
    [subjects.length, dailyGoal],
  );

  const addSubject = () => {
    const trimmed = subjectInput.trim();
    if (!trimmed) {
      return;
    }
    setSubjects((prev) => [...prev, trimmed]);
    setSubjectInput("");
  };

  const removeSubject = (name: string) => {
    setSubjects((prev) => prev.filter((subject) => subject !== name));
  };

  const handleStart = () => {
    if (!isValid) {
      return;
    }
    onComplete(subjects, dailyGoal);
  };

  return (
    <div className="onboarding-shell">
      <div className="onboarding-card card">
        <h1>Welcome to StudyStreak</h1>
        <p className="muted">
          Let&apos;s set up your study goals so you can start tracking your streak.
        </p>

        <label className="stacked">
          What are you studying?
          <input
            type="text"
            value={whatStudying}
            onChange={(event) => setWhatStudying(event.target.value)}
            placeholder="e.g. Computer Science"
          />
        </label>

        <label className="stacked">
          What year are you in?
          <select value={year} onChange={(event) => setYear(event.target.value)}>
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
            <option value="4">4</option>
            <option value="Postgrad">Postgrad</option>
            <option value="Other">Other</option>
          </select>
        </label>

        <div className="subject-builder">
          <label className="stacked">
            Subjects you want to track
            <div className="subject-input-row">
              <input
                type="text"
                value={subjectInput}
                onChange={(event) => setSubjectInput(event.target.value)}
                placeholder="e.g. Calculus"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addSubject();
                  }
                }}
              />
              <button type="button" onClick={addSubject} className="secondary">
                Add subject
              </button>
            </div>
          </label>
          <div className="onboarding-subject-list">
            {subjects.map((subject) => (
              <button
                key={subject}
                type="button"
                className="onboarding-subject-pill"
                onClick={() => removeSubject(subject)}
              >
                <span className="onboarding-subject-pill-label">{subject}</span>
                <span className="onboarding-subject-pill-remove" aria-hidden="true">
                  ✕
                </span>
              </button>
            ))}
          </div>
        </div>

        <label className="stacked">
          Daily study goal (minutes)
          <input
            type="number"
            min={1}
            value={dailyGoal}
            onChange={(event) =>
              setDailyGoal(Math.max(0, Number(event.target.value)))
            }
          />
        </label>

        <button
          type="button"
          className="primary-button static"
          disabled={!isValid}
          onClick={handleStart}
        >
          Start tracking
        </button>
      </div>
    </div>
  );
}
