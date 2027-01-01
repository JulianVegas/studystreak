import test from "node:test";
import assert from "node:assert/strict";
import { startFocus, pauseFocus, resumeFocus, focusElapsed, finishFocus } from "../src/focus.ts";
import { addSubject, getDefaultState, addTopic, renameTopic, setSubjectTerm, deleteSubject } from "../src/state.ts";
import { parseBackup, serializeBackup, validateState } from "../src/storage.ts";
import { weeklyTarget, plannedStudyDays, isPlannedRestDay } from "../src/weekly.ts";
const start = Date.parse("2027-03-01T00:00:00Z");
function profile() {
  let state = addSubject(getDefaultState(),"Astronomy");
  const id = state.subjects[0].id;
  state = addTopic(state,id,"Biosignatures");
  return {state,id,topic:state.topics[0].id};
}
test("v1 legacy backup is read without dropping records, v4 remains round-trip",()=>{
  const legacy = getDefaultState();
  const decoded = parseBackup(JSON.stringify({format:"StudyStreak",version:1,state:legacy}));
  assert.deepEqual(decoded,legacy);
  const {state,id,topic} = profile();
  const next = startFocus(state,id,topic,"interval",25,5,start);
  const restored = parseBackup(serializeBackup(next));
  assert.equal(JSON.parse(serializeBackup(next)).version,4);
  // JSON omits undefined fields; all persisted data is stable.
  assert.deepEqual(restored,JSON.parse(JSON.stringify(next)));
});
test("topics preserve stable identity, allow renaming, refuse duplicates and orphan deletion",()=>{
  const {state,id,topic}=profile();
  assert.equal(addTopic(state,id," biosignatures "),state);
  assert.equal(addTopic(state,"missing","New"),state);
  let next=renameTopic(state,topic,"Exoplanet spectra");
  assert.equal(next.topics[0].id,topic);assert.equal(next.topics[0].name,"Exoplanet spectra");
  next=setSubjectTerm(next,id,"SP1 2027");assert.equal(next.subjects[0].term,"SP1 2027");
  assert.equal(deleteSubject(next,id),next);
  validateState(next);
});
test("stopwatch uses active wall-clock time, not elapsed pause duration",()=>{
  const {state,id,topic}=profile();
  let next=startFocus(state,id,topic,"stopwatch",25,5,start);
  assert.equal(focusElapsed(next.focus,start+60_000),60_000);
  next={...next,focus:pauseFocus(next.focus,start+60_000)};
  assert.equal(focusElapsed(next.focus,start+9*60_000),60_000);
  // Simulate reload of an in-progress paused timer with a JSON backup.
  next=parseBackup(serializeBackup(next));
  next={...next,focus:resumeFocus(next.focus,start+9*60_000)};
  const done=finishFocus(next,start+11*60_000,"Concepts",false);
  assert.equal(done.sessions.length,1);
  assert.equal(done.sessions[0].durationMinutes,3);
  assert.equal(done.sessions[0].topicId,topic);
  assert.equal(done.sessions[0].mode,"stopwatch");
  assert.equal(done.sessions[0].note,"Concepts");
  assert.equal(done.focus,undefined);
  assert.equal(finishFocus(done,start+12*60_000),done);
});
test("interval caps focus time after expiry, logs separate break",()=>{
  const {state,id,topic}=profile();
  const next=startFocus(state,id,topic,"interval",25,5,start);
  assert.equal(focusElapsed(next.focus,start+30*60_000),25*60_000);
  const done=finishFocus(next,start+30*60_000,"",true);
  assert.equal(done.sessions[0].durationMinutes,25);
  assert.equal(done.breakUntil,new Date(start+35*60_000).toISOString());
  assert.equal(done.sessions.length,1);
  const again=startFocus(done,id,topic,"stopwatch",25,5,start+36*60_000);
  assert.equal(again.breakUntil,undefined);
});
test("reject invalid and duplicate focus starts; accidental subsecond logs are ignored",()=>{
  let {state,id,topic}=profile();
  assert.equal(startFocus(state,id,topic,"interval",0,5,start),state);
  assert.equal(startFocus(state,id,"wrong","stopwatch",25,5,start),state);
  state=startFocus(state,id,topic,"stopwatch",25,5,start);
  assert.equal(startFocus(state,id,topic,"stopwatch",25,5,start),state);
  assert.equal(finishFocus(state,start+500),state);
  assert.equal(focusElapsed(state.focus,start-10_000),0);
});
test("validate cross-references, impossible timer values and incompatible plans",()=>{
  const {state,id,topic}=profile();
  const next=startFocus(state,id,topic,"interval",25,5,start);
  assert.throws(()=>validateState({...next,focus:{...next.focus,topicId:"wrong"}}));
  assert.throws(()=>validateState({...next,focus:{...next.focus,elapsedMs:99*60_000}}));
  assert.throws(()=>validateState({...next,breakUntil:new Date(start).toISOString()}));
  assert.throws(()=>validateState({...state,settings:{...state.settings,studyDays:[1,1]}}));
  assert.throws(()=>validateState({...state,settings:{...state.settings,weeklyTargetMinutes:0}}));
});
test("weekly goals and rest days are additive, with unchanged legacy defaults",()=>{
  const legacy=getDefaultState().settings;
  assert.equal(weeklyTarget(legacy),840);
  assert.equal(plannedStudyDays(legacy).length,7);
  const plan={...legacy,weeklyTargetMinutes:600,studyDays:[1,2,3,4,5]};
  assert.equal(weeklyTarget(plan),600);
  assert.equal(isPlannedRestDay(plan,new Date(2027,0,2)),true);
  assert.equal(isPlannedRestDay(plan,new Date(2027,0,4)),false);
});
