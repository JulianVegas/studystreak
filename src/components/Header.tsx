import type { ReactNode } from "react";
export function Header({onLog,children}:{onLog:()=>void;children:ReactNode}) {
  return <header className="app-header workspace-header">
    <div className="brand">
      <div className="brand-mark" aria-hidden="true"><svg viewBox="0 0 44 44" width="40" height="40"><path d="M9 13h9a4 4 0 0 1 4 4v17a8 8 0 0 0-8-5H9zM35 13h-9a4 4 0 0 0-4 4v17a8 8 0 0 1 8-5h5z" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round"/><path d="m26 9 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
      <div><h1>StudyStreak<span className="brand-version">2.0</span></h1><p className="subtitle">Your learning workspace</p></div>
    </div>
    {children}
    <button className="workspace-log primary-button static" type="button" onClick={onLog}><span aria-hidden="true">＋</span> Log study session</button>
  </header>;
}
