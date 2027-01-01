import type { AppState } from "./types";
import { STORAGE_KEY, validateState } from "./storage.ts";

export type WriteResult="saved"|"conflict"|"failed";
type ProfileStorage=Pick<Storage,"getItem"|"setItem">;
type Lock=(task:()=>WriteResult)=>Promise<WriteResult>;

// One writer per tab. The expected byte snapshot preserves existing storage format.
// A Web Lock serializes cooperating tabs; the comparison rejects stale snapshots.
export class ProfileWriter {
  private queue:Promise<unknown>=Promise.resolve();
  private expected:string|null|undefined;
  private conflicted=false;
  private readonly storage:()=>ProfileStorage;
  private readonly lock:Lock;
  constructor(snapshot:string|null|undefined,storage:()=>ProfileStorage,lock:Lock) {
    this.expected=snapshot;this.storage=storage;this.lock=lock;
  }
  get conflict(){return this.conflicted;}
  checkExternal():boolean {
    if(this.conflicted)return true;
    if(this.expected===undefined)return false;
    try {
      if(this.storage().getItem(STORAGE_KEY)!==this.expected)this.conflicted=true;
    }catch { /* saving will report storage failures */ }
    return this.conflicted;
  }
  write(state:AppState):Promise<WriteResult> {
    // Freeze the candidate before awaiting a lock; never persist a subsequently mutated object.
    let raw:string;
    try {raw=JSON.stringify(validateState(state));}catch{return Promise.resolve("failed");}
    const task=async():Promise<WriteResult>=>{
      if(this.conflicted)return "conflict";
      if(this.expected===undefined)return "failed";
      try {
        return await this.lock(()=>{
          if(this.conflicted)return "conflict";
          const storage=this.storage();
          if(storage.getItem(STORAGE_KEY)!==this.expected){this.conflicted=true;return "conflict";}
          storage.setItem(STORAGE_KEY,raw);
          this.expected=raw;
          return "saved";
        });
      }catch{return "failed";}
    };
    const next=this.queue.then(task,task);
    this.queue=next;
    return next;
  }
}

export function browserProfileWriter(snapshot:string|null|undefined) {
  const lock:Lock=task=>{
    // Older browsers have best-effort snapshot checks, but no atomic inter-tab lock.
    if(typeof navigator.locks?.request==="function")return navigator.locks.request("studystreak-profile-write",{mode:"exclusive"},task);
    return Promise.resolve(task());
  };
  return new ProfileWriter(snapshot,()=>localStorage,lock);
}
