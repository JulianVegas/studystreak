import { useState } from "react";
import type { AppState, RecallRating, ReviewPrompt } from "../types";
import { activePrompts, addReviewPrompt, archiveReviewPrompt, duePrompts, editReviewPrompt, localDay, nextReview, recordReview, rescheduleReview, reviewSummary } from "../review";

interface Props {
  state: AppState;
  onChange: (state: AppState) => void;
  onCourses: () => void;
  initialTopicId?: string;
  initialDue?:boolean;
}

const ratingLabel: Record<RecallRating,string> = {
  again:"Couldn't recall",
  partial:"Partly correct",
  recalled:"Recalled accurately",
};

function ReviewAttemptForm({prompt,today,onFinish,onSkip}:{
  prompt:ReviewPrompt;
  today:string;
  onFinish:(response:string,unable:boolean,confidence:number|undefined,rating:RecallRating,correction:string)=>void;
  onSkip:()=>void;
}) {
  const [response,setResponse]=useState("");
  const [confidence,setConfidence]=useState("");
  const [revealed,setRevealed]=useState(false);
  const [unable,setUnable]=useState(false);
  const [correction,setCorrection]=useState("");
  return <section className="card review-attempt">
    <p className="eyebrow">{prompt.dueOn>today?"OPTIONAL EARLY PRACTICE":"RECALL PRACTICE"}</p>
    <h2>{prompt.question}</h2>
    {!revealed ? <>
      <p>Try answering without looking at your notes. It's fine if you can't remember.</p>
      <label className="stacked">Your answer<textarea rows={5} value={response} onChange={e=>setResponse(e.target.value)} placeholder="Explain, solve, or recall from memory…" /></label>
      <label className="stacked">Confidence before checking (optional)<select value={confidence} onChange={e=>setConfidence(e.target.value)}><option value="">Not rated</option>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n}{n===1?" · Very unsure":n===5?" · Very sure":""}</option>)}</select></label>
      <div className="action-row">
        <button type="button" className="primary-button static" disabled={!response.trim()} onClick={()=>setRevealed(true)}>Check answer</button>
        <button type="button" disabled={!!response.trim()} onClick={()=>{setUnable(true);setRevealed(true);}}>I couldn't recall</button>
      </div>
    </> : <>
      <div className="review-comparison">
        <div><h3>Your attempt</h3><p className="review-text">{unable?"Couldn't recall":response}</p>{confidence && <p className="muted">Confidence: {confidence}/5 before checking</p>}</div>
        <div><h3>Reference answer / rubric</h3><p className="review-text">{prompt.answerKey}</p>{prompt.source && <p className="muted review-text">Source: {prompt.source}</p>}</div>
      </div>
      <label className="stacked">What would you correct? (optional)<textarea rows={3} value={correction} onChange={e=>setCorrection(e.target.value)} /></label>
      <h3>How did you do?</h3>
      <p className="muted">Compare against your reference answer. This is your own report, not an automatically verified grade.</p>
      <div className="rating-grid">{(["again","partial","recalled"] as const).map(r=>
        <button type="button" key={r} disabled={unable && r!=="again"} onClick={()=>onFinish(response,unable,confidence?Number(confidence):undefined,r,correction)}>
          <strong>{ratingLabel[r]}</strong>
          <small>{r==="again"?"Revisit the fundamentals":r==="partial"?"Some important details missing":"Answer matched the rubric"}</small>
          <small>Next: {nextReview(prompt,r,today).dueOn}</small>
        </button>)}</div>
    </>}
    <button type="button" onClick={onSkip}>Skip without recording</button>
  </section>;
}

function PromptEditor({prompt, onSave, onCancel}:{
  prompt:ReviewPrompt;
  onSave:(question:string,answer:string,source:string)=>boolean;
  onCancel:()=>void;
}) {
  const [question,setQuestion]=useState(prompt.question);
  const [answer,setAnswer]=useState(prompt.answerKey);
  const [source,setSource]=useState(prompt.source??"");
  const [error,setError]=useState("");
  return <form className="settings-form" onSubmit={e=>{e.preventDefault();if(!onSave(question,answer,source))setError("Use a non-empty, unique question and answer.");}}>
    <label className="stacked">Edit question<textarea rows={2} value={question} onChange={e=>setQuestion(e.target.value)} required /></label>
    <label className="stacked">Edit reference answer<textarea rows={3} value={answer} onChange={e=>setAnswer(e.target.value)} required /></label>
    <label className="stacked">Edit source (optional)<input value={source} onChange={e=>setSource(e.target.value)} /></label>
    <p className="muted">Changing the question or answer starts a new revision. Previous attempts will remain in history.</p>
    <div className="action-row"><button type="submit">Save changes</button><button type="button" onClick={onCancel}>Cancel</button></div>
    {error && <p role="alert">{error}</p>}
  </form>;
}

export default function ReviewPanel({state,onChange,onCourses,initialTopicId,initialDue}:Props) {
  const today=localDay(new Date());
  const availableSubjects=new Set(state.subjects.filter(s=>!s.archived).map(s=>s.id));
  const topics=(state.topics ?? []).filter(t=>availableSubjects.has(t.subjectId));
  const [topicChoice,setTopicChoice]=useState(initialTopicId ?? "");
  const topicId=topics.some(t=>t.id===topicChoice)?topicChoice:topics[0]?.id??"";
  const [question,setQuestion]=useState("");
  const [answer,setAnswer]=useState("");
  const [source,setSource]=useState("");
  const [selected,setSelected]=useState<string|null>(()=>initialTopicId ? (duePrompts(state,today).find(p=>p.topicId===initialTopicId) ?? activePrompts(state).find(p=>p.topicId===initialTopicId))?.id ?? null : initialDue?(duePrompts(state,today)[0]?.id??null):null);
  const [editId,setEditId]=useState<string|null>(null);
  const [historyId,setHistoryId]=useState<string|null>(null);
  const [manage,setManage]=useState(false);
  const [create,setCreate]=useState(!!initialTopicId && !activePrompts(state).some(p=>p.topicId===initialTopicId));
  const [rescheduleId,setRescheduleId]=useState<string|null>(null);
  const [date,setDate]=useState("");
  const [message,setMessage]=useState("");
  const due=duePrompts(state,today), active=activePrompts(state);
  const current=active.find(p=>p.id===selected);
  const summary=reviewSummary(state,today);
  const topicLabel=(id:string)=>{
    const topic=state.topics?.find(t=>t.id===id);
    const subject=state.subjects.find(s=>s.id===topic?.subjectId);
    return `${subject?.name??"Subject"} · ${topic?.name??"Topic"}`;
  };
  const choose=(id:string)=>{setSelected(id);setMessage("");};
  return <div className="review-workspace">
    {!current&&<section className="card review-overview">
      <p className="eyebrow">LEARNING ENGINE</p>
      <h2>Make knowledge stick.</h2>
      <p className="muted">Recall first, check your answer, then revisit it on a later day.</p>
      <div className="review-stat-grid">
        <div><strong>{summary.due}</strong><span>Due now</span></div>
        <div><strong>{summary.todayAttempts}</strong><span>Attempts today</span></div>
        <div><strong>{summary.active}</strong><span>Active prompts</span></div>
      </div>
      <p>{summary.delayedCount===0?"No scheduled follow-up recall results yet.":`${summary.delayedRecalled} of ${summary.delayedCount} scheduled later-day attempts on current active prompt revisions self-rated accurate.`}</p>
      <p className="muted">These are observations, not a mastery score. Review spacing uses a transparent 1, 3, 7, 14, 30-day heuristic, not a scientifically optimized prediction.</p>
      {!current && <button type="button" className="primary-button static" disabled={!due.length} onClick={()=>choose(due[0].id)}>Start next due review</button>}
      {!due.length && !current && <p className="muted">{active.length?"You're caught up. Come back on the next review date, or practice early if you want.":"Create a topic-linked prompt to begin."}</p>}
    </section>}
    {message && <p className="card" role="status">{message}</p>}
    {current && <ReviewAttemptForm key={current.id+":"+current.revision+":"+current.dueOn} prompt={current} today={today}
      onSkip={()=>setSelected(null)}
      onFinish={(response,unable,confidence,rating,correction)=>{
        const next=recordReview(state,{promptId:current.id,promptRevision:current.revision,response,couldNotRecall:unable,confidence,rating,correction});
        if(next===state){setMessage("Review not saved. Check that the prompt has not changed.");return;}
        onChange(next);
        const revised=next.reviewPrompts?.find(p=>p.id===current.id);
        setSelected(null);
        setMessage(`Review recorded. Next review: ${revised?.dueOn}. You can stop here or choose another item.`);
      }} />}
    {!current && due.length>0 && <section className="card">
      <h3>Due queue</h3>
      <ul className="review-list">{due.map(p=><li key={p.id}><div><strong>{p.question}</strong><small>{topicLabel(p.topicId)} · Due {p.dueOn}</small></div><button type="button" onClick={()=>choose(p.id)}>Review</button></li>)}</ul>
    </section>}
    {!current && <section className="card">
      <h3>Create a recall prompt</h3>
      {!topics.length ? <><p>Create a topic in Subjects before adding questions.</p><button type="button" onClick={onCourses}>Go to subjects</button></> :
      <>
        <button type="button" aria-expanded={create} onClick={()=>setCreate(!create)}>{create?"Hide prompt editor":"New recall prompt"}</button>
        {create && <form className="settings-form" onSubmit={e=>{
          e.preventDefault();const next=addReviewPrompt(state,topicId,question,answer,source);
          if(next===state){setMessage("Choose a topic and enter a unique question with an answer.");return;}
          onChange(next);setQuestion("");setAnswer("");setSource("");setMessage("Prompt created. It's due today.");
        }}>
          <label className="stacked">Prompt topic<select value={topicId} onChange={e=>setTopicChoice(e.target.value)}>{topics.map(t=><option key={t.id} value={t.id}>{topicLabel(t.id)}</option>)}</select></label>
          <label className="stacked">Question or problem<textarea rows={3} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="What evidence would support this explanation?" required /></label>
          <label className="stacked">Reference answer / rubric<textarea rows={4} value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="What should a complete answer contain?" required /></label>
          <label className="stacked">Source (optional)<input value={source} onChange={e=>setSource(e.target.value)} placeholder="Textbook, page, lecture or URL" /></label>
          <button type="submit" disabled={!question.trim()||!answer.trim()}>Add recall prompt</button>
          <p className="muted">Write an answer you can check against a trusted source. StudyStreak does not generate or grade it.</p>
        </form>}
      </>}
    </section>}
    {!current && <section className="card">
      <h3>Prompt library</h3>
      <button type="button" aria-expanded={manage} onClick={()=>setManage(!manage)}>{manage?"Hide library":"Manage prompts and history"}</button>
      {manage && (!(state.reviewPrompts?.length) ? <p>No prompts yet.</p> :
        <ul className="review-list library-list">{state.reviewPrompts.map(p=>{
          const enabled=active.some(a=>a.id===p.id);
          const attempts=(state.reviewAttempts??[]).filter(a=>a.promptId===p.id).slice().sort((a,b)=>b.reviewedAt.localeCompare(a.reviewedAt));
          return <li key={p.id}><div className="library-entry">
            <strong>{p.question}</strong><small>{topicLabel(p.topicId)} · {p.archived?"Archived":!enabled?"Subject archived":`Due ${p.dueOn}`} · {attempts.length} attempt{attempts.length===1?"":"s"}</small>
            <div className="action-row">
              {enabled && <button type="button" onClick={()=>choose(p.id)}>{p.dueOn>today?"Practice early":"Review"}</button>}
              <button type="button" onClick={()=>setEditId(editId===p.id?null:p.id)}>Edit prompt</button>
              {enabled && <button type="button" onClick={()=>{setRescheduleId(rescheduleId===p.id?null:p.id);setDate(p.dueOn<today?today:p.dueOn);}}>Reschedule</button>}
              <button type="button" onClick={()=>{onChange(archiveReviewPrompt(state,p.id,!p.archived));if(selected===p.id)setSelected(null);}}>{p.archived?"Unarchive":"Archive"}</button>
              <button type="button" onClick={()=>setHistoryId(historyId===p.id?null:p.id)}>{historyId===p.id?"Hide history":"Review history"}</button>
            </div>
            {editId===p.id && <PromptEditor key={p.id+":"+p.revision} prompt={p} onCancel={()=>setEditId(null)} onSave={(q,a,s)=>{
              const next=editReviewPrompt(state,p.id,q,a,s);if(next===state)return false;onChange(next);setEditId(null);setMessage("Prompt updated; past attempts preserved.");return true;
            }} />}
            {rescheduleId===p.id && enabled && <form className="settings-form" onSubmit={e=>{e.preventDefault();const next=rescheduleReview(state,p.id,date,today);if(next===state){setMessage("Choose today or a later date.");return;}onChange(next);setRescheduleId(null);setMessage("Review rescheduled.");}}>
              <label className="stacked">New review date<input type="date" min={today} value={date} onChange={e=>setDate(e.target.value)} required /></label><button type="submit">Save date</button>
            </form>}
            {historyId===p.id && <div className="review-history">
              {attempts.length===0?<p>No attempts yet.</p>:attempts.map(a=><article key={a.id}><strong>{ratingLabel[a.rating]}</strong><small>{a.reviewedOn} · Revision {a.promptRevision}{a.reviewedOn<a.dueOnBefore?" · early practice":""}</small>
                <p className="review-text"><strong>Question: </strong>{a.question}</p>
                <p className="review-text"><strong>Your answer: </strong>{a.couldNotRecall?"Couldn't recall":a.response}</p>
                <p className="review-text"><strong>Reference: </strong>{a.answerKey}</p>
                {a.confidence!==undefined && <p>Pre-check confidence: {a.confidence}/5</p>}
                {a.correction && <p className="review-text"><strong>Correction: </strong>{a.correction}</p>}
              </article>)}
            </div>}
          </div></li>;
        })}</ul>)}
    </section>}
  </div>;
}
