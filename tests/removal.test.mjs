import test from 'node:test';
import assert from 'node:assert/strict';
import {getDefaultState,addSubject,addTopic,addSession,removeTopic,purgeSubject,removalImpact,archiveSubject} from '../src/state.ts';
import {saveAssessment} from '../src/planner.ts';
import {validateState,serializeBackup,parseBackup} from '../src/storage.ts';
import {addReviewPrompt,recordReview} from '../src/review.ts';
import {startFocus} from '../src/focus.ts';
const now=new Date('2027-01-01T12:00:00Z');
function fixture(){
 let s=addSubject(addSubject(getDefaultState(),'Astronomy'),'Math');
 const [a,b]=s.subjects.map(x=>x.id);
 s=addTopic(addTopic(addTopic(s,a,'Stars'),a,'Planets'),b,'Calculus');
 const [t,u,v]=s.topics.map(x=>x.id);
 for(const [subjectId,topicId] of [[a,t],[a,u],[b,v]]){
  s=addSession(s,{subjectId,topicId,startedAt:now.toISOString(),endedAt:now.toISOString(),durationMinutes:15});
  s=addReviewPrompt(s,topicId,'Question?','Answer','',now);
  const p=s.reviewPrompts.at(-1);
  s=recordReview(s,{promptId:p.id,promptRevision:1,response:'Answer',couldNotRecall:false,rating:'recalled'},now);
  s=saveAssessment(s,{subjectId,title:'Report '+topicId,dueOn:'2027-01-02',remainingMinutes:30});
 }
 return {s,a,b,t,u,v};
}
test('topic removal preserves time, unlinks only its sessions and removes only dependent recall data',()=>{
 const {s,t}=fixture();const after=removeTopic(s,t);
 assert.equal(after.topics.length,2);assert.equal(after.sessions.length,3);
 assert.equal(after.sessions[0].topicId,undefined);assert.deepEqual(after.sessions.slice(1),s.sessions.slice(1));
 assert.equal(after.reviewPrompts.length,2);assert.equal(after.reviewAttempts.length,2);
 assert.deepEqual(after.assessments,s.assessments);assert.doesNotThrow(()=>validateState(after));
 assert.equal(parseBackup(serializeBackup(after)).sessions.length,3);
 assert.equal(s.topics.length,3);
});
test('permanent subject removal deletes exactly its dependent records; other subject stays byte-identical',()=>{
 const {s,a,b}=fixture();const impact=removalImpact(s,'subject',a);
 assert.deepEqual([impact.topics,impact.sessions,impact.prompts,impact.attempts,impact.assessments],[2,2,2,2,2]);
 const after=purgeSubject(s,a);assert.deepEqual(after.subjects,[s.subjects[1]]);
 assert.deepEqual(after.sessions,s.sessions.filter(x=>x.subjectId===b));
 assert.deepEqual(after.assessments,s.assessments.filter(x=>x.subjectId===b));
 assert.deepEqual(after.reviewPrompts,[s.reviewPrompts[2]]);assert.deepEqual(after.reviewAttempts,[s.reviewAttempts[2]]);
 assert.doesNotThrow(()=>validateState(after));assert.equal(s.subjects.length,2);
});
test('active focus blocks topic/subject deletion; archive preserves data',()=>{
 const {s,a,t}=fixture();const focused=startFocus(s,a,t,'stopwatch',25,5,now.getTime());
 assert.equal(removeTopic(focused,t),focused);assert.equal(purgeSubject(focused,a),focused);
 assert.equal(removeTopic(s,'missing'),s);assert.equal(purgeSubject(s,'missing'),s);
 const archived=archiveSubject(s,a);assert.deepEqual(archived.sessions,s.sessions);assert.deepEqual(archived.reviewPrompts,s.reviewPrompts);assert.doesNotThrow(()=>validateState(archived));
});
