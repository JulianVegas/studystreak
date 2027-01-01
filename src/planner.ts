import { newId as uuid } from "./id.ts";
import type { AppState, Assessment } from "./types";
import { localDay, validDay, addCalendarDays } from "./review.ts";
import { plannedStudyDays, weeklyTarget } from "./weekly.ts";

export type AssessmentInput = Pick<Assessment,"subjectId"|"title"|"dueOn"|"remainingMinutes"|"notes">;

export function validEstimate(value: unknown): value is number | undefined {
  return value === undefined || (typeof value === "number" && Number.isInteger(value) && value>=1 && value<=100_000);
}

export function saveAssessment(state: AppState, input: AssessmentInput, id?: string): AppState {
  const existing=id ? state.assessments?.find(a=>a.id===id) : undefined;
  if ((id && !existing) || !state.subjects.some(s=>s.id===input.subjectId && (!s.archived || s.id===existing?.subjectId)) ||
      !input.title.trim() || !validDay(input.dueOn) || !validEstimate(input.remainingMinutes)) return state;
  const entry:Assessment={...input,title:input.title.trim(),notes:input.notes?.trim() || undefined,id:id ?? uuid(),done:existing?.done ?? false};
  return {...state,assessments:id ? state.assessments?.map(a=>a.id===id?entry:a) : [...(state.assessments ?? []),entry]};
}

export function setAssessmentDone(state:AppState,id:string,done:boolean):AppState {
  if (!state.assessments?.some(a=>a.id===id && a.done!==done)) return state;
  return {...state,assessments:state.assessments.map(a=>a.id===id?{...a,done}:a)};
}

export function removeAssessment(state:AppState,id:string):AppState {
  if (!state.assessments?.some(a=>a.id===id)) return state;
  return {...state,assessments:state.assessments.filter(a=>a.id!==id)};
}

export function openAssessments(state:AppState):Assessment[] {
  const active=new Set(state.subjects.filter(s=>!s.archived).map(s=>s.id));
  return (state.assessments ?? []).filter(a=>!a.done && active.has(a.subjectId))
    .sort((a,b)=>a.dueOn.localeCompare(b.dueOn) || a.id.localeCompare(b.id));
}

// Rolling seven days; estimates are user supplied. No work is assigned after its deadline.
// A study target is not a promise of availability. Unestimated/overdue work stays visible.
export function planWeek(state:AppState,now:Date) {
  const today=localDay(now), end=addCalendarDays(today,6);
  const studyDays=plannedStudyDays(state.settings);
  const daily=Math.floor(weeklyTarget(state.settings)/studyDays.length);
  const loggedToday=state.sessions.filter(s=>localDay(new Date(s.endedAt))===today).reduce((sum,s)=>sum+s.durationMinutes,0);
  const days=Array.from({length:7},(_,offset)=>{
    const date=addCalendarDays(today,offset);
    const weekday=new Date(date+"T00:00:00Z").getUTCDay();
    const rest=!studyDays.includes(weekday);
    const capacity=rest?0:Math.max(0,daily-(offset===0?Math.ceil(loggedToday):0));
    return {date,rest,capacity,available:capacity,allocations:[] as {id:string;minutes:number}[]};
  });
  const open=openAssessments(state);
  const overdue=open.filter(a=>a.dueOn<today);
  const upcoming=open.filter(a=>a.dueOn>=today && a.dueOn<=end);
  const later=open.filter(a=>a.dueOn>end);
  const unknown=upcoming.filter(a=>a.remainingMinutes===undefined);
  const unallocated:{id:string;minutes:number}[]=[];
  for(const assessment of upcoming) {
    if (assessment.remainingMinutes===undefined) continue;
    let remaining=assessment.remainingMinutes;
    for(const day of days) {
      if(day.date>assessment.dueOn || remaining===0) break;
      const minutes=Math.min(day.available,remaining);
      if(minutes>0) {
        day.allocations.push({id:assessment.id,minutes});
        day.available-=minutes;
        remaining-=minutes;
      }
    }
    if(remaining>0) unallocated.push({id:assessment.id,minutes:remaining});
  }
  return {today,end,days,overdue,upcoming,later,unknown,unallocated,
    plannedMinutes:days.reduce((n,d)=>n+d.capacity-d.available,0),
    unallocatedMinutes:unallocated.reduce((n,a)=>n+a.minutes,0)};
}
