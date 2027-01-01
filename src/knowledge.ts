import type { AppState, RecallRating, ReviewAttempt, ReviewPrompt } from "./types";
import { activePrompts, addCalendarDays, localDay } from "./review.ts";

export type TopicStatus="no-prompts"|"unattempted"|"needs-practice"|"partial-coverage"|"self-rated-recalled";
export interface PromptEvidence {
  prompt: ReviewPrompt;
  latest?: ReviewAttempt;
  attempts: number;
  delayed: number;
  delayedRecalled: number;
  due: boolean;
}
const zeroRatings=():Record<RecallRating,number>=>({again:0,partial:0,recalled:0});

// Current, active prompt revisions only. Historical attempts remain in Review.
// No inferred mastery, no extrapolation to untested material.
export function knowledgeSnapshot(state:AppState,now:Date,window:7|30=7) {
  const today=localDay(now),start=addCalendarDays(today,1-window);
  const prompts=activePrompts(state);
  const revision=new Map(prompts.map(p=>[p.id,p.revision]));
  const byPrompt=new Map<string,ReviewAttempt[]>();
  for(const attempt of state.reviewAttempts ?? []) {
    if(revision.get(attempt.promptId)!==attempt.promptRevision || attempt.reviewedOn>today || Date.parse(attempt.reviewedAt)>now.getTime()) continue;
    const arr=byPrompt.get(attempt.promptId)??[];
    arr.push(attempt);byPrompt.set(attempt.promptId,arr);
  }
  const byTopic=new Map<string,PromptEvidence[]>();
  for(const p of prompts) {
    // Compare instants (not ISO text, which can be imported with offsets).
    const attempts=(byPrompt.get(p.id)??[]).sort((a,b)=>Date.parse(a.reviewedAt)-Date.parse(b.reviewedAt));
    const firstDay=attempts.reduce((d,a)=>a.reviewedOn<d?a.reviewedOn:d,attempts[0]?.reviewedOn??today);
    const delayed=attempts.filter(a=>a.reviewedOn>firstDay&&a.reviewedOn>=a.dueOnBefore);
    const e:PromptEvidence={prompt:p,latest:attempts.at(-1),attempts:attempts.length,delayed:delayed.length,delayedRecalled:delayed.filter(a=>a.rating==="recalled").length,due:p.dueOn<=today};
    const arr=byTopic.get(p.topicId)??[];arr.push(e);byTopic.set(p.topicId,arr);
  }
  const days=Array.from({length:window},(_,i)=>({date:addCalendarDays(start,i),minutes:0,ratings:zeroRatings()}));
  const dayMap=new Map(days.map(d=>[d.date,d]));
  const topicMinutes=new Map<string,number>();
  let unassignedMinutes=0;
  for(const session of state.sessions) {
    if(Date.parse(session.endedAt)>now.getTime())continue;
    const day=dayMap.get(localDay(new Date(session.endedAt)));
    if(!day)continue;
    day.minutes+=session.durationMinutes;
    if(session.topicId)topicMinutes.set(session.topicId,(topicMinutes.get(session.topicId)??0)+session.durationMinutes);
    else unassignedMinutes+=session.durationMinutes;
  }
  for(const attempts of byPrompt.values())for(const a of attempts){
    const day=dayMap.get(a.reviewedOn);if(day)day.ratings[a.rating]++;
  }
  const activeSubjects=state.subjects.filter(s=>!s.archived);
  const courses=activeSubjects.map(subject=>{
    const topics=(state.topics??[]).filter(t=>t.subjectId===subject.id).map(topic=>{
      const evidence=byTopic.get(topic.id)??[];
      const latest=zeroRatings();
      let attempted=0;
      for(const e of evidence)if(e.latest){attempted++;latest[e.latest.rating]++;}
      const status:TopicStatus=!evidence.length?"no-prompts":!attempted?"unattempted":latest.again+latest.partial>0?"needs-practice":attempted<evidence.length?"partial-coverage":"self-rated-recalled";
      return {topic,evidence,status,attempted,total:evidence.length,latest,due:evidence.filter(e=>e.due).length,
        delayed:evidence.reduce((n,e)=>n+e.delayed,0),delayedRecalled:evidence.reduce((n,e)=>n+e.delayedRecalled,0),
        minutes:topicMinutes.get(topic.id)??0};
    });
    return {subject,topics};
  });
  const topics=courses.flatMap(c=>c.topics);
  const ratings=days.reduce((sum,d)=>({again:sum.again+d.ratings.again,partial:sum.partial+d.ratings.partial,recalled:sum.recalled+d.ratings.recalled}),zeroRatings());
  return {today,start,window,days,courses,topics,ratings,unassignedMinutes,studyMinutes:days.reduce((n,d)=>n+d.minutes,0),
    coveredTopics:topics.filter(t=>t.attempted>0).length,totalTopics:topics.length,
    attemptedPrompts:topics.reduce((n,t)=>n+t.attempted,0),totalPrompts:prompts.length,
    due:topics.reduce((n,t)=>n+t.due,0),delayed:topics.reduce((n,t)=>n+t.delayed,0),delayedRecalled:topics.reduce((n,t)=>n+t.delayedRecalled,0)};
}
