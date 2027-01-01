import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { runInNewContext } from "node:vm";
const code=readFileSync(new URL("../dist/service-worker.js",import.meta.url),"utf8");
const html=readFileSync(new URL("../dist/index.html",import.meta.url),"utf8");
function harness(scope="https://example.com/study/") {
  const handlers={}, items=new Map(), deleted=[], cacheKeys=["other-app","studystreak-precache:"+scope+":old","studystreak-cache-v1"];
  let name, network=true;
  const store={async addAll(requests){for(const r of requests){const path=new URL(r.url).pathname.slice(new URL(scope).pathname.length);assert.ok(existsSync(new URL("../dist/"+path,import.meta.url)),path);items.set(r.url,new Response(path));}},async match(req){return items.get(typeof req==="string"?req:req.url)?.clone();}};
  const caches={async open(key){name=key;return store;},async keys(){return cacheKeys;},async delete(key){deleted.push(key);return true;}};
  const self={registration:{scope},clients:{async claim(){}},addEventListener(k,cb){handlers[k]=cb;}};
  runInNewContext(code,{self,caches,URL,Request,Response,fetch:async()=>{if(!network)throw Error("offline");return new Response("network");}});
  return {items,deleted,get name(){return name;},offline(){network=false;},async event(type,request){let result;handlers[type]({request,waitUntil(p){result=p;},respondWith(p){result=p;}});return await result;}};
}
test("built worker precaches every compiled entry referenced by HTML and manifest",async()=>{
  const h=harness(); await h.event("install");
  for(const match of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) assert.ok(h.items.has("https://example.com/study/"+match[1]),match[1]);
  assert.ok(h.items.has("https://example.com/study/icons/icon-512.png"));
  assert.match(h.name,/:[0-9a-f]{24}$/);
});
test("offline navigation and cached JS work on a subpath",async()=>{
  const h=harness(); await h.event("install");h.offline();
  const result=await h.event("fetch",{method:"GET",url:"https://example.com/study/",mode:"navigate"});
  assert.equal(await result.text(),"index.html");
  const asset=[...h.items.keys()].find(x=>x.endsWith(".js"));
  assert.equal(await (await h.event("fetch",{method:"GET",url:asset,mode:"cors"})).text(),new URL(asset).pathname.replace("/study/",""));
});
test("activation preserves unrelated and differently scoped caches",async()=>{
  const h=harness(); await h.event("install");await h.event("activate");
  assert.deepEqual(h.deleted,["studystreak-precache:https://example.com/study/:old"]);
  const root=harness("https://example.com/");await root.event("install");await root.event("activate");
  assert.deepEqual(root.deleted,["studystreak-precache:https://example.com/:old","studystreak-cache-v1"]);
});
test("unrelated requests, non-GET, and uncached paths are not intercepted",async()=>{
  const h=harness();await h.event("install");
  assert.equal(await h.event("fetch",{method:"POST",url:"https://example.com/study/index.html"}),undefined);
  assert.equal(await h.event("fetch",{method:"GET",url:"https://example.com/another",mode:"navigate"}),undefined);
  assert.equal(await h.event("fetch",{method:"GET",url:"https://example.com/study/unknown"}),undefined);
});
test("controlling worker serves its own release HTML while online, preventing mixed-version offline reloads",async()=>{
  const h=harness();await h.event("install");
  const result=await h.event("fetch",{method:"GET",url:"https://example.com/study/",mode:"navigate"});
  assert.equal(await result.text(),"index.html");
});
