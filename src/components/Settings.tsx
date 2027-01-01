import { useEffect, useState } from "react";
import type { StudySettings, Subject } from "../types";
import { weeklyTarget, plannedStudyDays } from "../weekly";

interface SettingsProps {
  settings: StudySettings;
  subjects: Subject[];
  onChange: (newSettings: StudySettings) => void;
  onArchiveSubject: (subjectId: string) => void;
  onUnarchiveSubject: (subjectId: string) => void;
  activeFocusSubjectId?: string;
}

export default function Settings({
  settings,
  subjects,
  onChange,
  onArchiveSubject,
  onUnarchiveSubject,
  activeFocusSubjectId,
}: SettingsProps) {
  const [dailyTargetMinutes, setDailyTargetMinutes] = useState(
    settings.dailyTargetMinutes,
  );
  const [streakThresholdMinutes, setStreakThresholdMinutes] = useState(
    settings.streakThresholdMinutes,
  );
  const [weekly, setWeekly] = useState(() => weeklyTarget(settings));
  const [studyDays, setStudyDays] = useState(() => plannedStudyDays(settings));
  const [darkMode, setDarkMode] = useState(settings.darkMode);

  useEffect(() => {
    setDailyTargetMinutes(settings.dailyTargetMinutes);
    setStreakThresholdMinutes(settings.streakThresholdMinutes);
    setDarkMode(settings.darkMode);
    setWeekly(weeklyTarget(settings));
    setStudyDays(plannedStudyDays(settings));
  }, [settings]);

  const isValid = [dailyTargetMinutes, streakThresholdMinutes, weekly].every(v => Number.isFinite(v) && v > 0) && studyDays.length > 0;

  const handleSave = () => {
    if (!isValid) return;
    onChange({
      dailyTargetMinutes,
      streakThresholdMinutes,
      darkMode,
      weeklyTargetMinutes: weekly,
      studyDays,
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
        <label className="stacked">Weekly study target (minutes)
          <input type="number" min={1} value={weekly} onChange={e=>setWeekly(Number(e.target.value))} />
        </label>
        <fieldset className="study-days">
          <legend>Planned study days</legend>
          {[1,2,3,4,5,6,0].map(day => <label key={day}><input type="checkbox" checked={studyDays.includes(day)} onChange={e => setStudyDays(prev => e.target.checked ? [...prev,day] : prev.filter(d=>d!==day))} />{["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][day]}</label>)}
        </fieldset>
        <p className="muted">Choose your routine. Rest days do not change your actual historical streak.</p>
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
                  disabled={subject.id === activeFocusSubjectId}
                  onClick={() => onArchiveSubject(subject.id)}
                >
                  Archive
                </button>
              </li>
            ))}
          </ul>
        )}
        {subjects.some(s=>s.archived) && <><h3>Archived subjects</h3><ul className="subject-manage-list">{subjects.filter(s=>s.archived).map(s=><li key={s.id}><span>{s.name}</span><button type="button" onClick={()=>onUnarchiveSubject(s.id)}>Unarchive</button></li>)}</ul></>}
      </div>
    </section>
  );
}
