import test from "node:test";
import assert from "node:assert/strict";
import {dashboardSummary,sessionsToday,sessionsInWeek} from "../src/dashboard.ts";
import {getDefaultState,addSubject,addSession} from "../src/state.ts";
import {knowledgeSnapshot} from "../src/knowledge.ts";
import {planWeek} from "../src/planner.ts";
import {getStreaks} from "../src/streaks.ts";
function profile() {return addSubject(getDefaultState(),"Astronomy");}
function log(s,start,end,minutes) {return addSession(s,{subjectId:s.subjects[0].id,startedAt:start.toISOString(),endedAt:end.toISOString(),durationMinutes:minutes});}
test("dashboard and activity views assign overnight sessions to completion date; legacy streak preserved",()=>{
  const now=new Date(2027,2,1,10);
  let s=profile();
  s=log(s,new Date(2027,1,28,23,45),new Date(2027,2,1,0,15),30);
  const d=dashboardSummary(s,now);
  assert.equal(d.todayMinutes,30);assert.equal(d.weekMinutes,30);assert.equal(d.todaySessions,1);
  assert.equal(sessionsToday(s.sessions,new Date(2027,1,28,23,59)).length,0);
  assert.equal(sessionsInWeek(s.sessions,new Date(2027,1,28),now).length,0);
  assert.equal(knowledgeSnapshot(s,now).days.at(-1).minutes,30);
  assert.equal(planWeek(s,now).days[0].capacity,90);
  assert.equal(getStreaks(s.sessions,30,new Date(2027,2,2,12)).current,0);
});
test("future logs excluded, rest day configurable, no forced study on rest",()=>{
  const now=new Date(2027,2,6,10);
  let s=profile();s={...s,settings:{...s.settings,weeklyTargetMinutes:600,studyDays:[1,2,3,4,5]}};
  s=log(s,new Date(2027,2,5,15),new Date(2027,2,5,16),60);
  s=log(s,new Date(2027,2,6,13),new Date(2027,2,6,14),60);
  const d=dashboardSummary(s,now);
  assert.equal(d.todayMinutes,0);assert.equal(d.weekMinutes,60);assert.equal(d.target,600);assert.equal(d.rest,true);
});
test("completion week correctly handles daylight-saving and year boundaries",()=>{
  const now=new Date(2027,3,5,10);
  let s=profile();s=log(s,new Date(2027,3,4,23,45),new Date(2027,3,5,0,15),30);
  assert.equal(dashboardSummary(s,now).weekMinutes,30);
  s=log(s,new Date(2026,11,31,23,30),new Date(2027,0,1,0,30),60);
  assert.equal(dashboardSummary(s,new Date(2027,0,1,10)).todayMinutes,60);
});
