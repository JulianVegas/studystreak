import test from "node:test";
import assert from "node:assert/strict";
import { getStreaks } from "../src/streaks.ts";
import { loadState, saveState, serializeBackup, parseBackup, STORAGE_KEY } from "../src/storage.ts";
import { getDefaultState, addSubject, addSession, archiveSubject, updateSession, deleteSession } from "../src/state.ts";

const localDate = (y,m,d,h=12) => new Date(y,m-1,d,h);
const day = (d,minutes=30) => ({id: String(d), subjectId: "a", startedAt: localDate(2027,1,d).toISOString(), endedAt: localDate(2027,1,d,13).toISOString(), durationMinutes: minutes});
const now = localDate(2027,1,5);
test("yesterday's current streak survives until today ends", () => assert.deepEqual(getStreaks([day(3),day(4)],30,now),{current:2,longest:2}));
test("qualifying today extends rather than doubles the streak", () => assert.deepEqual(getStreaks([day(3),day(4),day(5,15),day(5,15)],30,now),{current:3,longest:3}));
test("a missed completed day resets current, retaining longest", () => assert.deepEqual(getStreaks([day(1),day(2),day(3)],30,now),{current:0,longest:3}));
test("incomplete today, future and empty sessions are handled", () => {
  assert.deepEqual(getStreaks([day(4),day(5,10),day(6,60)],30,now),{current:1,longest:1});
  assert.deepEqual(getStreaks([],30,now),{current:0,longest:0});
});
test("calendar-day calculation crosses DST and year boundaries", () => {
  const dates = [localDate(2026,10,3),localDate(2026,10,4),localDate(2026,10,5)];
  const sessions = dates.map((date,i)=>({...day(1),id:String(i),startedAt:date.toISOString()}));
  assert.deepEqual(getStreaks(sessions,30,dates[2]),{current:3,longest:3});
  const crossYear = [localDate(2026,12,31),localDate(2027,1,1)].map((date,i)=>({...day(1),id:String(i),startedAt:date.toISOString()}));
  assert.deepEqual(getStreaks(crossYear,30,localDate(2027,1,2)),{current:2,longest:2});
});
function populated() {
  const state = addSubject(getDefaultState(),"Astronomy");
  return addSession(state,{...day(4),subjectId:state.subjects[0].id});
}
function memory(initial=null) {
  let raw = initial;
  return {getItem(key){assert.equal(key,STORAGE_KEY); return raw;},setItem(key,value){assert.equal(key,STORAGE_KEY);raw=value;}};
}
test("existing v1 storage remains readable, backup round trips notes and archive", () => {
  let state=populated();
  state=updateSession(state,state.sessions[0].id,{note:"Read chapter 1"});
  state=archiveSubject(state,state.subjects[0].id);
  const store=memory(JSON.stringify(state));
  assert.deepEqual(loadState(store).state,state);
  assert.deepEqual(parseBackup(serializeBackup(state)),state);
  const restored=memory(); saveState(state,restored);
  assert.deepEqual(loadState(restored).state,state);
});
test("empty profile can be backed up",()=>assert.deepEqual(parseBackup(serializeBackup(getDefaultState())),getDefaultState()));
test("malformed existing data is retained for recovery",()=>{
  const store=memory("{broken");
  const result=loadState(store);
  assert.equal(result.state,null);assert.ok(result.error);assert.equal(result.raw,"{broken");
  assert.equal(store.getItem(STORAGE_KEY),"{broken");
});
test("reject bad backup version, duplicate IDs, missing subject and invalid settings",()=>{
  const valid=populated();
  const wrap=state=>JSON.stringify({format:"StudyStreak",version:1,state});
  assert.throws(()=>parseBackup("{}"));
  assert.throws(()=>parseBackup(JSON.stringify({format:"StudyStreak",version:2,state:valid})));
  assert.throws(()=>parseBackup(wrap({...valid,subjects:[]})));
  assert.throws(()=>parseBackup(wrap({...valid,sessions:[valid.sessions[0],valid.sessions[0]]})));
  assert.throws(()=>parseBackup(wrap({...valid,settings:{...valid.settings,dailyTargetMinutes:-1}})));
});
test("failed save does not pretend to succeed",()=>{
  assert.throws(()=>saveState(populated(),{setItem(){throw Error("quota exceeded");}}),/quota exceeded/);
});
test("editing/deleting sessions preserves the subject",()=>{
  const state=populated(), id=state.sessions[0].id;
  const updated=updateSession(state,id,{durationMinutes:45});
  assert.equal(updated.sessions[0].durationMinutes,45);
  assert.equal(state.sessions[0].durationMinutes,30);
  const deleted=deleteSession(updated,id);
  assert.equal(deleted.sessions.length,0);assert.equal(deleted.subjects.length,1);
});
