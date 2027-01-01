import { useState } from "react";
import type { Subject, Topic } from "../types";

interface Props {
  subject: Subject | null;
  topics: Topic[];
  onRemoveSubject:(id:string)=>void;
  onRemoveTopic:(id:string)=>void;
  onAddSubject: (name: string) => void;
  onRenameSubject: (id: string, name: string) => void;
  onTerm: (id: string, label: string) => void;
  onAddTopic: (id: string, name: string) => boolean;
  onRenameTopic: (id: string, name: string) => boolean;
}

export default function CourseEditor({subject, topics, onAddSubject, onRenameSubject, onTerm, onAddTopic, onRenameTopic,onRemoveSubject,onRemoveTopic}: Props) {
  const [newSubject, setNewSubject] = useState("");
  const [topicName, setTopicName] = useState("");
  const [rename, setRename] = useState(subject?.name ?? "");
  const [term, setTerm] = useState(subject?.term ?? "");
  const [editing, setEditing] = useState<string | null>(null);
  const [topicEdit, setTopicEdit] = useState("");
  const [message, setMessage] = useState("");
  return <section className="card">
    <h2>{subject?"Course library":"Create a course"}</h2>
    <form className="settings-form inline-editor" onSubmit={e => {e.preventDefault(); if(newSubject.trim()){onAddSubject(newSubject.trim());setNewSubject("");}}}>
      <label className="stacked">New subject / course<input value={newSubject} onChange={e=>setNewSubject(e.target.value)} placeholder="e.g. Astrobiology" /></label>
      <button type="submit" disabled={!newSubject.trim()}>Add course</button>
    </form>
    {subject && <>
      <div className="course-heading"><h3>{subject.name}</h3><button type="button" className="quiet-danger" onClick={()=>onRemoveSubject(subject.id)}>Remove subject</button></div>
      {subject.term&&<p className="muted course-term">{subject.term}</p>}
      <h3>Topics</h3>
      <p className="muted">Break this subject into the concepts you want to learn.</p>
      <form className="settings-form inline-editor" onSubmit={e=>{e.preventDefault(); if(onAddTopic(subject.id,topicName)){setTopicName("");setMessage("");}else setMessage("Enter a unique topic name.");}}>
        <label className="stacked">New topic<input value={topicName} onChange={e=>setTopicName(e.target.value)} placeholder="e.g. Biosignatures" /></label>
        <button type="submit" disabled={!topicName.trim()}>Add topic</button>
      </form>
      {!topics.some(t=>t.subjectId===subject.id)&&<p className="muted topic-empty">No topics yet. Add your first concept above.</p>}
      <ul className="subject-manage-list">{topics.filter(t=>t.subjectId===subject.id).map(t=><li key={t.id}>
        {editing === t.id ? <form className="settings-form inline-editor" onSubmit={e=>{e.preventDefault();if(onRenameTopic(t.id,topicEdit)){setEditing(null);setMessage("");}else setMessage("Enter a unique topic name.");}}>
          <label className="stacked">Rename topic<input value={topicEdit} onChange={e=>setTopicEdit(e.target.value)} /></label>
          <div className="action-row"><button type="submit">Save topic</button><button type="button" onClick={()=>setEditing(null)}>Cancel</button></div>
        </form>: <><span>{t.name}</span><div className="topic-actions"><button type="button" onClick={()=>{setEditing(t.id);setTopicEdit(t.name);}}>Rename</button><button type="button" className="quiet-danger" aria-label={`Remove topic ${t.name}`} onClick={()=>onRemoveTopic(t.id)}>Remove</button></div></>}
      </li>)}</ul>
      <details className="course-meta"><summary>Edit course name and study period</summary>
      <form className="settings-form inline-editor" onSubmit={e=>{e.preventDefault(); if (rename.trim()) onRenameSubject(subject.id,rename.trim());}}>
        <label className="stacked">Course name<input value={rename} onChange={e=>setRename(e.target.value)} /></label>
        <button type="submit" disabled={!rename.trim()}>Save name</button>
      </form>
      <form className="settings-form inline-editor" onSubmit={e=>{e.preventDefault();onTerm(subject.id,term);}}>
        <label className="stacked">Study period / semester<input value={term} onChange={e=>setTerm(e.target.value)} placeholder="e.g. Semester 1, 2027" /></label>
        <button type="submit">Save study period</button>
      </form>
</details>
    </>}
    {message && <p role="status">{message}</p>}
  </section>;
}
