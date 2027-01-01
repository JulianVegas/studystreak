import test from "node:test";
import assert from "node:assert/strict";
import {getDefaultState,addSubject,addTopic,archiveSubject,addSession} from "../src/state.ts";
import {addReviewPrompt,recordReview,editReviewPrompt,archiveReviewPrompt} from "../src/review.ts";
import {knowledgeSnapshot} from "../src/knowledge.ts";
const first=new Date(2027,2,1,10),second=new Date(2027,2,2,10),third=new Date(2027,2,3,10);
function profile() {
  let s=addSubject(getDefaultState(),"Astronomy");
  s=addTopic(s,s.subjects[0].id,"Stars");
  s=addTopic(s,s.subjects[0].id,"Planets");
  s=addReviewPrompt(s,s.topics[0].id,"Explain A","A","",first);
  s=addReviewPrompt(s,s.topics[0].id,"Explain B","B","",first);
  return s;
}
function attempt(s,id,rating,now=first){
  const p=s.reviewPrompts.find(p=>p.id===id);
  return recordReview(s,{promptId:id,promptRevision:p.revision,response:rating==="again"?"":"Answer",couldNotRecall:rating==="again",rating},now);
}
test("unpracticed and unprompted topics are distinct, minutes do not imply recall",()=>{
  let s=profile();
  s=addSession(s,{subjectId:s.subjects[0].id,topicId:s.topics[1].id,startedAt:first.toISOString(),endedAt:first.toISOString(),durationMinutes:45});
  const k=knowledgeSnapshot(s,second);
  assert.equal(k.topics[0].status,"unattempted");assert.equal(k.topics[1].status,"no-prompts");
  assert.equal(k.topics[1].minutes,45);assert.equal(k.coveredTopics,0);
  assert.equal(k.totalTopics,2);assert.equal(k.totalPrompts,2);assert.equal(k.due,2);
});
test("latest per prompt, not repeated attempts, determines map counts",()=>{
  let s=profile();const [a,b]=s.reviewPrompts;
  s=attempt(s,a.id,"recalled");
  let k=knowledgeSnapshot(s,second);
  assert.equal(k.topics[0].status,"partial-coverage");assert.equal(k.attemptedPrompts,1);
  s=attempt(s,a.id,"recalled",second);s=attempt(s,b.id,"recalled",second);
  k=knowledgeSnapshot(s,second);
  assert.equal(k.topics[0].status,"self-rated-recalled");
  assert.equal(k.attemptedPrompts,2);assert.equal(k.ratings.recalled,3);
  assert.equal(k.delayed,1);assert.equal(k.delayedRecalled,1);
  s=attempt(s,a.id,"again",third);
  k=knowledgeSnapshot(s,third);
  assert.equal(k.topics[0].status,"needs-practice");
  assert.deepEqual(k.topics[0].latest,{again:1,partial:0,recalled:1});
});
test("revision changes and archived prompts exclude stale evidence without deleting history",()=>{
  let s=profile();const [a,b]=s.reviewPrompts;
  s=attempt(s,a.id,"recalled");s=attempt(s,b.id,"recalled");
  s=editReviewPrompt(s,a.id,"Changed","A new key","",second);
  s=archiveReviewPrompt(s,b.id,true);
  let k=knowledgeSnapshot(s,second);
  assert.equal(k.attemptedPrompts,0);assert.equal(k.totalPrompts,1);assert.equal(k.ratings.recalled,0);
  assert.equal(s.reviewAttempts.length,2);
  s=archiveSubject(s,s.subjects[0].id);k=knowledgeSnapshot(s,third);
  assert.equal(k.totalTopics,0);assert.equal(k.totalPrompts,0);assert.equal(k.due,0);
});
test("scheduled later-day evidence excludes early rehearsals, future attempts and same-day repeats",()=>{
  let s=profile();const a=s.reviewPrompts[0];
  s=attempt(s,a.id,"recalled");s=attempt(s,a.id,"recalled",first);
  s=attempt(s,a.id,"recalled",second);s=attempt(s,a.id,"recalled",third);
  let k=knowledgeSnapshot(s,second);
  assert.equal(k.ratings.recalled,3);assert.equal(k.delayed,1);
  k=knowledgeSnapshot(s,third);
  assert.equal(k.ratings.recalled,4);assert.equal(k.delayed,1);
});
test("7/30-day activity honors local calendar, future records, and unassigned time",()=>{
  let s=profile();
  const subjectId=s.subjects[0].id;
  const log=(date,mins,topicId)=>{s=addSession(s,{subjectId,topicId,startedAt:date.toISOString(),endedAt:date.toISOString(),durationMinutes:mins});};
  log(new Date(2027,1,15,12),30,s.topics[0].id);
  log(new Date(2027,2,1,12),20);
  log(new Date(2027,2,3,13),100);
  const k=knowledgeSnapshot(s,third,7),long=knowledgeSnapshot(s,third,30);
  assert.equal(k.studyMinutes,20);assert.equal(k.unassignedMinutes,20);assert.equal(k.days.length,7);
  assert.equal(long.studyMinutes,50);assert.equal(long.topics[0].minutes,30);assert.equal(long.days.length,30);
});
test("latest chronology handles offsets and daylight-saving dates",()=>{
  let s=profile();const a=s.reviewPrompts[0];
  s=attempt(s,a.id,"partial",first);s=attempt(s,a.id,"recalled",second);
  s={...s,reviewAttempts:s.reviewAttempts.reverse().map((a,i)=>({...a,reviewedAt:i===0?"2027-03-02T10:00:00+11:00":"2027-02-28T23:00:00Z"}))};
  const k=knowledgeSnapshot(s,third);
  assert.equal(k.topics[0].latest.recalled,1);
  const dst=knowledgeSnapshot(s,new Date(2027,3,6,12));
  assert.deepEqual(dst.days.map(d=>d.date),["2027-03-31","2027-04-01","2027-04-02","2027-04-03","2027-04-04","2027-04-05","2027-04-06"]);
});
