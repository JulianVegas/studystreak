import { useState } from "react";

interface OnboardingProps {
  onComplete: (initialSubjects: string[], dailyTargetMinutes: number) => void;
}

export default function Onboarding({onComplete}:OnboardingProps) {
  const [subjectInput,setSubjectInput]=useState("");
  const [subjects,setSubjects]=useState<string[]>([]);
  const [dailyGoal,setDailyGoal]=useState(120);
  const [message,setMessage]=useState("");
  const addSubject=()=>{
    const name=subjectInput.trim();
    if(!name)return;
    if(subjects.some(s=>s.toLowerCase()===name.toLowerCase())) {setMessage("That subject is already in your list.");return;}
    setSubjects(prev=>[...prev,name]);setSubjectInput("");setMessage("");
  };
  const valid=subjects.length>0&&Number.isFinite(dailyGoal)&&dailyGoal>0;
  return <div className="onboarding-shell">
    <aside className="welcome-art" aria-label="About StudyStreak">
      <div className="welcome-brand"><span className="welcome-symbol" aria-hidden="true"><svg viewBox="0 0 44 44" width="32" height="32"><path d="M9 13h9a4 4 0 0 1 4 4v17a8 8 0 0 0-8-5H9zM35 13h-9a4 4 0 0 0-4 4v17a8 8 0 0 1 8-5h5z" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round"/><path d="m26 9 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg></span> StudyStreak</div>
      <div className="welcome-copy"><p className="eyebrow">A SPACE TO LEARN</p><h2>Small steps.<br/>Deep understanding.</h2><p>Build a rhythm for your studies, revisit what you learn and make room for real life.</p></div>
      <svg className="welcome-orbits" viewBox="0 0 340 280" fill="none" aria-hidden="true"><circle cx="220" cy="152" r="112"/><circle cx="220" cy="152" r="79"/><circle cx="220" cy="152" r="46"/><ellipse cx="220" cy="152" rx="142" ry="45" transform="rotate(-32 220 152)"/><circle cx="108" cy="152" r="7" className="orbit-star"/><circle cx="266" cy="152" r="5" className="orbit-star"/><circle cx="220" cy="152" r="17" className="orbit-center"/></svg>
      <div className="welcome-footer"><span className="local-dot"/> Private by design · works offline</div>
    </aside>
    <div className="onboarding-card">
      <div className="setup-heading"><p className="eyebrow">YOUR WORKSPACE</p><h1>Make it yours.</h1><p className="muted">Add the subjects you’re studying and choose a daily target. You can change these anytime.</p></div>
      <div className="subject-builder">
        <label className="stacked" htmlFor="initial-subject">Subjects you want to track</label>
        <div className="subject-input-row"><input id="initial-subject" type="text" value={subjectInput} onChange={e=>setSubjectInput(e.target.value)} placeholder="e.g. Calculus" onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();addSubject();}}}/><button type="button" onClick={addSubject} className="secondary">Add subject</button></div>
        {message&&<p role="status">{message}</p>}
        <div className="onboarding-subject-list">{subjects.map(subject=><button key={subject} type="button" className="onboarding-subject-pill" aria-label={"Remove "+subject} onClick={()=>setSubjects(prev=>prev.filter(s=>s!==subject))}><span>{subject}</span><span aria-hidden="true">×</span></button>)}</div>
      </div>
      <label className="stacked">Daily study goal (minutes)<input type="number" min={1} value={dailyGoal} onChange={e=>setDailyGoal(Math.max(0,Number(e.target.value)))}/></label>
      <div className="goal-presets">{[30,60,90,120].map(n=><button key={n} type="button" className={dailyGoal===n?"preset active":"preset"} aria-pressed={dailyGoal===n} onClick={()=>setDailyGoal(n)}>{n} min</button>)}</div>
      <button type="button" className="primary-button static" disabled={!valid} onClick={()=>onComplete(subjects,dailyGoal)}>Start tracking <span aria-hidden="true">→</span></button>
      <small className="muted">Your schedule is yours. Adjust your goals whenever life changes.</small>
    </div>
  </div>;
}
