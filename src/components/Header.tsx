interface HeaderProps {
  currentStreak: number;
  longestStreak: number;
}

export function Header({ currentStreak, longestStreak }: HeaderProps) {
  return (
    <header className="app-header">
      <div>
        <h1>StudyStreak</h1>
        <p className="subtitle">Plan, practice and track your learning</p>
      </div>
      <div className="streak-stats">
        <div>
          <span className="label">Current streak</span>
          <strong>{currentStreak} days</strong>
        </div>
        <div>
          <span className="label">Longest streak</span>
          <strong>{longestStreak} days</strong>
        </div>
      </div>
    </header>
  );
}
