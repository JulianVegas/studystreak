import test from "node:test";
import assert from "node:assert/strict";
import {ProfileWriter} from "../src/profileWriter.ts";
import {loadState,STORAGE_KEY} from "../src/storage.ts";
import {getDefaultState,addSubject} from "../src/state.ts";
import {newId} from "../src/id.ts";
const profile=name=>addSubject(getDefaultState(),name);
function harness(raw=null){
  let queue=Promise.resolve(),fail=false;
  const storage={getItem:key=>{assert.equal(key,STORAGE_KEY);return raw;},setItem:(key,value)=>{assert.equal(key,STORAGE_KEY);if(fail)throw Error("quota");raw=value;}};
  const lock=task=>{const next=queue.then(task);queue=next.catch(()=>{});return next;};
  return {storage,lock,writer:()=>new ProfileWriter(loadState(storage).snapshot,()=>storage,lock),raw:()=>raw,fail:v=>{fail=v;}};
}
test("concurrent tabs cannot both overwrite the same original profile",async()=>{
  const h=harness(),a=h.writer(),b=h.writer();
  const first=profile("Astronomy"),second=profile("Math");
  const result=await Promise.all([a.write(first),b.write(second)]);
  assert.deepEqual(result,["saved","conflict"]);assert.deepEqual(JSON.parse(h.raw()),first);
  assert.equal(await b.write(second),"conflict");
  const fresh=h.writer();assert.equal(await fresh.write(second),"saved");
});
test("queued same-tab drafts persist in order, with no stale overwrite",async()=>{
  const h=harness(),a=h.writer(),first=profile("Astronomy"),second=addSubject(first,"Math");
  assert.deepEqual(await Promise.all([a.write(first),a.write(second)]),["saved","saved"]);
  assert.deepEqual(JSON.parse(h.raw()),second);
});
test("outside edits, storage removal and failed writes do not destroy original",async()=>{
  const initial=profile("Original"),h=harness(JSON.stringify(initial)),a=h.writer();
  h.fail(true);assert.equal(await a.write(profile("Draft")),"failed");assert.deepEqual(JSON.parse(h.raw()),initial);
  h.fail(false);const other=profile("Other");h.storage.setItem(STORAGE_KEY,JSON.stringify(other));
  assert.equal(a.checkExternal(),true);assert.equal(await a.write(profile("Draft")),"conflict");
  assert.deepEqual(JSON.parse(h.raw()),other);
});
test("recovery can explicitly replace unchanged corrupt bytes but not a newly changed profile",async()=>{
  const h=harness("{bad"),a=h.writer(),next=profile("Restored");
  assert.equal(await a.write(next),"saved");assert.deepEqual(JSON.parse(h.raw()),next);
  const h2=harness("{bad"),b=h2.writer();h2.storage.setItem(STORAGE_KEY,"{different");
  assert.equal(await b.write(next),"conflict");assert.equal(h2.raw(),"{different");
});
test("read failure never writes unknown previous data; failed validation never reaches storage",async()=>{
  const h=harness(),a=new ProfileWriter(undefined,()=>h.storage,h.lock);
  assert.equal(await a.write(profile("New")),"failed");assert.equal(h.raw(),null);
  assert.equal(await h.writer().write({subjects:[]}),"failed");assert.equal(h.raw(),null);
});
test("crypto UUIDs are unique RFC v4 identifiers",()=>{
  const ids=Array.from({length:1000},()=>newId());
  assert.equal(new Set(ids).size,ids.length);
  for(const id of ids)assert.match(id,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
});
