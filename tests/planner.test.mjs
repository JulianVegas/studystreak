import test from "node:test";
import assert from "node:assert/strict";
import {addSubject,getDefaultState,archiveSubject,deleteSubject} from "../src/state.ts";
import {saveAssessment,setAssessmentDone,removeAssessment,planWeek} from "../src/planner.ts";
import {parseBackup,serializeBackup,validateState} from "../src/storage.ts";
const now=new Date(2027,2,1,10); // Monday
function profile() {
  let state=addSubject(getDefaultState(),"Astronomy");
  state={...state,settings:{...state.settings,weeklyTargetMinutes:600,studyDays:[1,2,3,4,5]}};
  return state;
}
function add(state,title,dueOn,remainingMinutes) {
  return saveAssessment(state,{subjectId:state.subjects[0].id,title,dueOn,remainingMinutes});
}
test("earliest deadline allocation never exceeds capacity, double counts, or uses rest days",()=>{
  let state=profile();
  state=add(state,"Report","2027-03-03",300);
  state=add(state,"Quiz","2027-03-01",90);
  state=add(state,"Reading","2027-03-05",120);
  const p=planWeek(state,now);
  const [report,quiz,reading]=state.assessments;
  assert.deepEqual(p.days[0].allocations,[{id:quiz.id,minutes:90},{id:report.id,minutes:30}]);
  assert.equal(p.plannedMinutes,480);
  assert.deepEqual(p.unallocated,[{id:report.id,minutes:30}]);
  assert.equal(p.days[3].allocations[0].id,reading.id);
  assert.ok(p.days.every(d=>d.available>=0 && (!d.rest || !d.allocations.length)));
  for(const day of p.days) for(const a of day.allocations) assert.ok(day.date<=state.assessments.find(x=>x.id===a.id).dueOn);
});
test("remaining capacity accounts for logged today time only; overdue and unknown remain explicit",()=>{
  let state=profile();
  state={...state,sessions:[{id:"today",subjectId:state.subjects[0].id,startedAt:new Date(2027,2,1,8).toISOString(),endedAt:new Date(2027,2,1,9).toISOString(),durationMinutes:60}]};
  state=add(state,"Overdue","2027-02-28",100);
  state=add(state,"Unknown","2027-03-02");
  state=add(state,"Today","2027-03-01",80);
  state=add(state,"Later","2027-03-08",200);
  const p=planWeek(state,now);
  assert.equal(p.days[0].capacity,60);
  assert.equal(p.plannedMinutes,60);
  assert.equal(p.unallocatedMinutes,20);
  assert.equal(p.overdue.length,1);
  assert.equal(p.unknown.length,1);
  assert.equal(p.later.length,1);
  assert.equal(p.upcoming.length,2);
});
test("completion, reopening, archival, editing and deliberate deletion preserve other records",()=>{
  let state=add(profile(),"Assignment","2027-03-05",120);
  const a=state.assessments[0];
  assert.equal(deleteSubject(state,a.subjectId),state);
  state=setAssessmentDone(state,a.id,true);
  assert.equal(planWeek(state,now).plannedMinutes,0);
  state=setAssessmentDone(state,a.id,false);
  state=saveAssessment(state,{...a,remainingMinutes:30},a.id);
  assert.equal(planWeek(state,now).plannedMinutes,30);
  const archived=archiveSubject(state,a.subjectId);
  assert.equal(planWeek(archived,now).plannedMinutes,0);
  assert.equal(archived.assessments.length,1);
  assert.equal(removeAssessment(state,a.id).assessments.length,0);
});
test("planner data round trips and real v1-v3 backups remain accepted",()=>{
  const state=add(profile(),"Essay","2027-03-02",45);
  const raw=JSON.stringify(state);
  assert.deepEqual(parseBackup(serializeBackup(state)),JSON.parse(raw));
  assert.equal(JSON.parse(serializeBackup(state)).version,4);
  const legacy=profile();
  for(const version of [1,2,3]) assert.deepEqual(parseBackup(JSON.stringify({format:"StudyStreak",version,state:legacy})),legacy);
});
test("invalid dates, negative/fractional estimates, unknown subjects and duplicate IDs fail safely",()=>{
  const state=profile();
  assert.equal(add(state,"Bad","2027-02-29",10),state);
  assert.equal(add(state,"Bad","2027-03-02",0),state);
  assert.equal(add(state,"Bad","2027-03-02",2.5),state);
  const next=add(state,"Good","2027-03-02",20);
  const a=next.assessments[0];
  assert.throws(()=>validateState({...next,assessments:[a,a]}));
  assert.throws(()=>validateState({...next,assessments:[{...a,subjectId:"missing"}]}));
});
test("local dates remain consecutive across Melbourne daylight saving transition",()=>{
  const state=profile();
  const plan=planWeek(state,new Date(2027,3,2,12));
  assert.deepEqual(plan.days.map(d=>d.date),["2027-04-02","2027-04-03","2027-04-04","2027-04-05","2027-04-06","2027-04-07","2027-04-08"]);
});
