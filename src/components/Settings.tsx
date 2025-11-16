import { useEffect, useState } from "react";
import type { StudySettings, Subject } from "../types";

interface SettingsProps {
  settings: StudySettings;
  subjects: Subject[];
  onChange: (newSettings: StudySettings) => void;
  onArchiveSubject: (subjectId: string) => void;
}

export default function Settings({
  settings,
  subjects,
  onChange,
  onArchiveSubject,
}: SettingsProps) {
  const [dailyTargetMinutes, setDailyTargetMinutes] = useState(
    settings.dailyTargetMinutes,
  );
  const [streakThresholdMinutes, setStreakThresholdMinutes] = useState(
    settings.streakThresholdMinutes,
  );
  const [darkMode, setDarkMode] = useState(settings.darkMode);

  useEffect(() => {
    setDailyTargetMinutes(settings.dailyTargetMinutes);
    setStreakThresholdMinutes(settings.streakThresholdMinutes);
    setDarkMode(settings.darkMode);
  }, [settings]);

  const isValid = dailyTargetMinutes > 0 && streakThresholdMinutes > 0;

  const handleSave = () => {
    if (!isValid) return;
    onChange({
      dailyTargetMinutes,
      streakThresholdMinutes,
      darkMode,
    });
  };

  const activeSubjects = subjects.filter((subject) => !subject.archived);

  return (
    <section className="card settings-card">
      <h2>Settings</h2>
      <p className="muted">Adjust your daily goal, streak threshold, and theme.</p>

      <div className="settings-form">
        <label className="stacked">
          Daily study target (minutes)
          <input
            type="number"
            min={1}
            value={dailyTargetMinutes}
            onChange={(event) =>
              setDailyTargetMinutes(Math.max(0, Number(event.target.value)))
            }
          />
        </label>
        <label className="stacked">
          Minutes required for a day to count towards your streak
          <input
            type="number"
            min={1}
            value={streakThresholdMinutes}
            onChange={(event) =>
              setStreakThresholdMinutes(Math.max(0, Number(event.target.value)))
            }
          />
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={darkMode}
            onChange={(event) => setDarkMode(event.target.checked)}
          />
          <span>Dark mode</span>
        </label>
        <button
          type="button"
          className="primary-button static"
          disabled={!isValid}
          onClick={handleSave}
        >
          Save
        </button>
      </div>
      <div className="subjects-manager">
        <h3>Subjects</h3>
        <p className="muted">
          Archive subjects you no longer study. Archived subjects stay in history
          but are hidden from new sessions.
        </p>
        {activeSubjects.length === 0 ? (
          <p className="muted">All subjects are archived.</p>
        ) : (
          <ul className="subject-manage-list">
            {activeSubjects.map((subject) => (
              <li key={subject.id}>
                <span>{subject.name}</span>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => onArchiveSubject(subject.id)}
                >
                  Archive
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
