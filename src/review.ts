import { newId as uuid } from "./id.ts";
import type { AppState, RecallRating, ReviewPrompt } from "./types";

export const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const;

export function localDay(date: Date): string {
  return `${String(date.getFullYear()).padStart(4,"0")}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}

export function validDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y,m,d] = value.split("-").map(Number);
  const actual = new Date(0);
  actual.setUTCFullYear(y,m-1,d);
  return actual.getUTCFullYear()===y && actual.getUTCMonth()===m-1 && actual.getUTCDate()===d;
}

export function addCalendarDays(day: string, days: number): string {
  if (!validDay(day) || !Number.isInteger(days)) throw new Error("Invalid review date.");
  const [y,m,d] = day.split("-").map(Number);
  const result = new Date(0);
  result.setUTCFullYear(y,m-1,d+days);
  return result.toISOString().slice(0,10);
}

export function activePrompts(state: AppState): ReviewPrompt[] {
  const subjects = new Set(state.subjects.filter(s=>!s.archived).map(s=>s.id));
  const topics = new Set((state.topics ?? []).filter(t=>subjects.has(t.subjectId)).map(t=>t.id));
  return (state.reviewPrompts ?? []).filter(p=>!p.archived && topics.has(p.topicId));
}

export function duePrompts(state: AppState, day: string): ReviewPrompt[] {
  return activePrompts(state).filter(p=>p.dueOn<=day).sort((a,b)=>a.dueOn.localeCompare(b.dueOn) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

function availableTopic(state: AppState, topicId: string): boolean {
  const topic=state.topics?.find(t=>t.id===topicId);
  return !!topic && state.subjects.some(s=>s.id===topic.subjectId && !s.archived);
}

export function addReviewPrompt(state: AppState, topicId: string, question: string, answerKey: string, source: string, now = new Date()): AppState {
  const q=question.trim(), a=answerKey.trim();
  if (!availableTopic(state,topicId) || !q || !a || !Number.isFinite(now.getTime())) return state;
  if (state.reviewPrompts?.some(p=>p.topicId===topicId && p.question.trim().toLowerCase()===q.toLowerCase() && !p.archived)) return state;
  return {...state,reviewPrompts:[...(state.reviewPrompts ?? []),{id:uuid(),topicId,question:q,answerKey:a,source:source.trim() || undefined,createdAt:now.toISOString(),revision:1,stage:0,dueOn:localDay(now)}]};
}

export function editReviewPrompt(state: AppState, id: string, question: string, answerKey: string, source: string, now = new Date()): AppState {
  const prompt=state.reviewPrompts?.find(p=>p.id===id);
  const q=question.trim(), a=answerKey.trim(), s=source.trim() || undefined;
  if (!prompt || !q || !a || !Number.isFinite(now.getTime())) return state;
  if (state.reviewPrompts?.some(p=>p.id!==id && p.topicId===prompt.topicId && p.question.toLowerCase()===q.toLowerCase() && !p.archived)) return state;
  // A changed question/key constitutes a new prompt revision; old attempts are kept.
  const changed = prompt.question!==q || prompt.answerKey!==a;
  return {...state,reviewPrompts:state.reviewPrompts?.map(p=>p.id===id?{...p,question:q,answerKey:a,source:s,...(changed?{revision:p.revision+1,stage:0,dueOn:localDay(now)}:{})}:p)};
}

export function archiveReviewPrompt(state: AppState,id:string,archive:boolean): AppState {
  if (!state.reviewPrompts?.some(p=>p.id===id)) return state;
  return {...state,reviewPrompts:state.reviewPrompts.map(p=>p.id===id?{...p,archived:archive}:p)};
}

export function rescheduleReview(state: AppState,id:string,day:string,today:string): AppState {
  if (!validDay(day) || !validDay(today) || day<today || !activePrompts(state).some(p=>p.id===id)) return state;
  return {...state,reviewPrompts:state.reviewPrompts?.map(p=>p.id===id?{...p,dueOn:day}:p)};
}

export function nextReview(prompt: ReviewPrompt, rating: RecallRating, today: string): { stage:number; dueOn:string } {
  const early = today < prompt.dueOn;
  if (rating==="recalled") {
    // Early successful practice does not advance or push away a scheduled review.
    if (early) return {stage:prompt.stage,dueOn:prompt.dueOn};
    const stage=Math.min(prompt.stage+1,REVIEW_INTERVALS.length);
    return {stage,dueOn:addCalendarDays(today,REVIEW_INTERVALS[stage-1])};
  }
  const stage=rating==="again"?0:Math.max(0,prompt.stage-1);
  const tomorrow=addCalendarDays(today,1);
  return {stage,dueOn:early && prompt.dueOn<tomorrow?prompt.dueOn:tomorrow};
}

export interface RecallInput {
  promptId:string;
  promptRevision:number;
  response:string;
  couldNotRecall:boolean;
  confidence?:number;
  rating:RecallRating;
  correction?:string;
}

export function recordReview(state: AppState, input: RecallInput, now=new Date()): AppState {
  const prompt=activePrompts(state).find(p=>p.id===input.promptId && p.revision===input.promptRevision);
  const response=input.response.trim();
  if (!prompt || !Number.isFinite(now.getTime()) || (input.couldNotRecall ? !!response || input.rating!=="again" : !response) ||
      !["again","partial","recalled"].includes(input.rating) ||
      (input.confidence!==undefined && (!Number.isInteger(input.confidence) || input.confidence<1 || input.confidence>5))) return state;
  const day=localDay(now), next=nextReview(prompt,input.rating,day);
  return {
    ...state,
    reviewPrompts:state.reviewPrompts?.map(p=>p.id===prompt.id?{...p,...next}:p),
    reviewAttempts:[...(state.reviewAttempts ?? []),{
      id:uuid(),promptId:prompt.id,promptRevision:prompt.revision,question:prompt.question,answerKey:prompt.answerKey,source:prompt.source,
      response,couldNotRecall:input.couldNotRecall,confidence:input.confidence,rating:input.rating,correction:input.correction?.trim() || undefined,
      reviewedAt:now.toISOString(),reviewedOn:day,dueOnBefore:prompt.dueOn,dueOnAfter:next.dueOn,stageAfter:next.stage,scheduleVersion:1,
    }],
  };
}

export function reviewSummary(state: AppState, today: string) {
  const due=duePrompts(state,today).length;
  const current=new Map(activePrompts(state).map(p=>[p.id,p.revision]));
  const attempts=(state.reviewAttempts ?? []).filter(a=>current.get(a.promptId)===a.promptRevision);
  const todayAttempts=attempts.filter(a=>a.reviewedOn===today);
  const scheduled=attempts.filter(a=>a.reviewedOn>=a.dueOnBefore);
  // Count only attempts made on later calendar days than the first attempt on the same revision.
  const first=new Map<string,string>();
  for (const a of attempts) {
    const key=a.promptId+":"+a.promptRevision, existing=first.get(key);
    if (!existing || a.reviewedOn<existing) first.set(key,a.reviewedOn);
  }
  const delayed=scheduled.filter(a=>a.reviewedOn>(first.get(a.promptId+":"+a.promptRevision) ?? a.reviewedOn));
  return {due,active:current.size,todayAttempts:todayAttempts.length,delayedCount:delayed.length,delayedRecalled:delayed.filter(a=>a.rating==="recalled").length};
}
