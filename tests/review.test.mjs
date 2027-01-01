import test from "node:test";
import assert from "node:assert/strict";
import { getDefaultState, addSubject, addTopic, archiveSubject } from "../src/state.ts";
import { addReviewPrompt, editReviewPrompt, archiveReviewPrompt, rescheduleReview, recordReview, activePrompts, duePrompts, localDay, validDay, addCalendarDays, reviewSummary } from "../src/review.ts";
import { serializeBackup, parseBackup, validateState } from "../src/storage.ts";
const date=(day)=>new Date(day+"T12:00:00");
const first="2027-03-01";
function profile(){
  let state=addSubject(getDefaultState(),"Astrobiology");
  const subject=state.subjects[0].id;
  state=addTopic(state,subject,"Biosignatures");
  const topic=state.topics[0].id;
  state=addReviewPrompt(state,topic,"What is a biosignature?","An observable indication of life.","Course notes",date(first));
  const prompt=state.reviewPrompts[0].id;
  return {state,subject,topic,prompt};
}
function attempt(state, id, day, rating="recalled",extra={}){
  return recordReview(state,{promptId:id,promptRevision:state.reviewPrompts.find(p=>p.id===id).revision,response:"An observable indication of life.",couldNotRecall:false,confidence:4,rating,...extra},date(day));
}
test("calendar dates are valid over DST, month/year and leap boundaries",()=>{
  assert.equal(validDay("2027-02-29"),false);
  assert.equal(validDay("2028-02-29"),true);
  assert.equal(validDay("2027-13-01"),false);
  assert.equal(addCalendarDays("2027-12-31",1),"2028-01-01");
  assert.equal(addCalendarDays("2027-04-03",2),"2027-04-05");
  assert.equal(localDay(date(first)),first);
});
test("new prompt is due today, duplicate/question/subject validated",()=>{
  const {state,topic,prompt,subject}=profile();
  assert.equal(duePrompts(state,first)[0].id,prompt);
  assert.equal(addReviewPrompt(state,topic," what is a biosignature? ","Other","",date(first)),state);
  assert.equal(addReviewPrompt(state,"missing","New","Key","",date(first)),state);
  assert.equal(addReviewPrompt(state,topic,"","Key","",date(first)),state);
  const archived=archiveSubject(state,subject);
  assert.equal(addReviewPrompt(archived,topic,"New","Key","",date(first)),archived);
  assert.deepEqual(activePrompts(archived),[]);
});
test("due successful recall advances 1, 3, 7, 14, 30 and caps",()=>{
  let {state,prompt}=profile();
  let day=first;
  for(const interval of [1,3,7,14,30,30]){
    state=attempt(state,prompt,day);
    const due=state.reviewPrompts[0].dueOn;
    assert.equal(due,addCalendarDays(day,interval));
    assert.equal(duePrompts(state,day).length,0);
    assert.equal(duePrompts(state,due).length,1);
    day=due;
  }
  assert.equal(state.reviewPrompts[0].stage,5);
  assert.equal(state.reviewAttempts.length,6);
  assert.equal(reviewSummary(state,day).delayedCount,5);
  assert.equal(reviewSummary(state,day).delayedRecalled,5);
});
test("early successful practice does not postpone or advance; early failure shortens",()=>{
  let {state,prompt}=profile();
  state=attempt(state,prompt,first);
  state=attempt(state,prompt,"2027-03-02");
  assert.equal(state.reviewPrompts[0].dueOn,"2027-03-05");
  state=attempt(state,prompt,"2027-03-03");
  assert.equal(state.reviewPrompts[0].dueOn,"2027-03-05");
  assert.equal(state.reviewPrompts[0].stage,2);
  state=attempt(state,prompt,"2027-03-03","partial");
  assert.equal(state.reviewPrompts[0].dueOn,"2027-03-04");
  assert.equal(state.reviewPrompts[0].stage,1);
  state=attempt(state,prompt,"2027-03-04","again",{response:"",couldNotRecall:true,correction:"Revisit evidence"});
  assert.equal(state.reviewPrompts[0].stage,0);
  assert.equal(state.reviewPrompts[0].dueOn,"2027-03-05");
  assert.equal(state.reviewAttempts.at(-1).couldNotRecall,true);
  assert.equal(state.reviewAttempts.at(-1).correction,"Revisit evidence");
});
test("overdue review schedules relative to actual review day",()=>{
  const {state,prompt}=profile();
  const next=attempt(state,prompt,"2027-03-10");
  assert.equal(next.reviewPrompts[0].dueOn,"2027-03-11");
  assert.equal(next.reviewAttempts[0].dueOnBefore,first);
});
test("empty response cannot be scored; unable response cannot be credited",()=>{
  const {state,prompt}=profile();
  assert.equal(attempt(state,prompt,first,"recalled",{response:""}),state);
  assert.equal(attempt(state,prompt,first,"recalled",{response:"",couldNotRecall:true}),state);
  assert.equal(attempt(state,prompt,first,"again",{response:"Text",couldNotRecall:true}),state);
  assert.equal(attempt(state,prompt,first,"partial",{confidence:6}),state);
  assert.equal(attempt(state,prompt,first,"recalled",{promptRevision:2}),state);
});
test("prompt edits preserve old response and key; content change resets schedule",()=>{
  let {state,prompt}=profile();
  state=attempt(state,prompt,first);
  const original=state.reviewAttempts[0];
  state=editReviewPrompt(state,prompt,"Explain a biosignature","A potentially biological signal.","New source",date("2027-03-02"));
  assert.equal(state.reviewPrompts[0].revision,2);
  assert.equal(state.reviewPrompts[0].stage,0);
  assert.equal(state.reviewPrompts[0].dueOn,"2027-03-02");
  assert.deepEqual(state.reviewAttempts[0],original);
  assert.equal(reviewSummary(state,"2027-03-02").delayedCount,0);
  validateState(state);
});
test("manual scheduling and archives preserve honest past attempts",()=>{
  let {state,prompt}=profile();
  state=attempt(state,prompt,first);
  assert.equal(rescheduleReview(state,prompt,"2027-02-28",first),state);
  state=rescheduleReview(state,prompt,"2027-03-12",first);
  assert.equal(state.reviewPrompts[0].dueOn,"2027-03-12");
  assert.equal(state.reviewAttempts[0].dueOnAfter,"2027-03-02");
  state=archiveReviewPrompt(state,prompt,true);
  assert.equal(duePrompts(state,"2027-03-13").length,0);
  assert.equal(state.reviewAttempts.length,1);
  assert.equal(attempt(state,prompt,"2027-03-13"),state);
  state=archiveReviewPrompt(state,prompt,false);
  assert.equal(duePrompts(state,"2027-03-13").length,1);
});
test("v4 backups roundtrip review records, v1 through v3 remain accepted",()=>{
  let {state,prompt}=profile();
  state=attempt(state,prompt,first);
  assert.deepEqual(parseBackup(serializeBackup(state)),JSON.parse(JSON.stringify(state)));
  assert.deepEqual(parseBackup(JSON.stringify({format:"StudyStreak",version:3,state})),JSON.parse(JSON.stringify(state)));
  for (const version of [1,2]) assert.deepEqual(parseBackup(JSON.stringify({format:"StudyStreak",version,state:getDefaultState()})),getDefaultState());
});
test("backup rejects malformed, duplicate, orphan and inconsistent review data",()=>{
  let {state,prompt}=profile();
  state=attempt(state,prompt,first);
  const p=state.reviewPrompts[0],a=state.reviewAttempts[0];
  for (const invalid of [
    {...state,reviewPrompts:[{...p,topicId:"missing"}]},
    {...state,reviewPrompts:[{...p,dueOn:"2027-02-30"}]},
    {...state,reviewPrompts:[p,p]},
    {...state,reviewPrompts:[]},
    {...state,reviewAttempts:[{...a,promptRevision:99}]},
    {...state,reviewAttempts:[a,a]},
    {...state,reviewAttempts:[{...a,confidence:6}]},
    {...state,reviewAttempts:[{...a,couldNotRecall:true}]},
    {...state,reviewAttempts:[{...a,dueOnAfter:first}]}
  ]) assert.throws(()=>validateState(invalid));
});
