import {useState} from "react";
import type {AppState} from "../types";
import ModalFrame from "./ModalFrame";
import {removalImpact} from "../state";
import {downloadStudyBackup} from "../backupDownload";

export type RemovalRequest={kind:"subject"|"topic";id:string;archiveOnly?:boolean};

export default function RemovalDialog({state,request,onClose,onArchive,onRemove}:{state:AppState;request:RemovalRequest;onClose:()=>void;onArchive:()=>void;onRemove:()=>void}){
  const [permanent,setPermanent]=useState(request.kind==="topic");
  const [backupError,setBackupError]=useState(false);
  const target=request.kind==="subject"?state.subjects.find(s=>s.id===request.id):state.topics?.find(t=>t.id===request.id);
  if(!target)return null;
  const impact=removalImpact(state,request.kind,request.id);
  const isSubject=request.kind==="subject";
  const count=(n:number,singular:string,plural=singular+"s")=>n+" "+(n===1?singular:plural);
  const locked=isSubject?state.focus?.subjectId===request.id:state.focus?.topicId===request.id;
  return <ModalFrame title={`Remove ${request.kind}?`} onClose={onClose}>
    <p className="removal-name">{target.name}</p>
    {locked?<p>Finish or discard the current focus session before removing this {request.kind}.</p>:<>
      {isSubject&&!request.archiveOnly&&<fieldset className="removal-options"><legend>Choose how to remove this subject</legend>
        <label><input type="radio" name="remove-mode" checked={!permanent} onChange={()=>setPermanent(false)}/><span><strong>Archive subject (recommended)</strong><small>Hide it from new study sessions and active work. Keep all records; restore it from Settings.</small></span></label>
        <label><input type="radio" name="remove-mode" checked={permanent} onChange={()=>setPermanent(true)}/><span><strong>Delete permanently</strong><small>Remove this subject and every record belonging to it.</small></span></label></fieldset>}
      {isSubject&&request.archiveOnly&&<p>Archive this subject? You can restore it from Settings. Existing records are kept.</p>}
      {permanent&&<div className="removal-warning"><strong>This cannot be undone without a backup.</strong>
        {isSubject?<p>Deletes {count(impact.topics,"topic")}, {count(impact.sessions,"study session")}, {count(impact.assessments,"assessment")}, {count(impact.prompts,"recall prompt")} and {count(impact.attempts,"recall attempt")}. All other subjects stay unchanged.</p>:<p>Deletes this topic, {count(impact.prompts,"recall prompt")} and {count(impact.attempts,"recall attempt")}. {count(impact.sessions,"linked study session")} {impact.sessions===1?"is":"are"} kept as general study for the same subject.</p>}
        {isSubject&&state.subjects.length===1&&<p>Removing your last subject returns you to the welcome screen.</p>}
        <button type="button" onClick={()=>{try{downloadStudyBackup(state);setBackupError(false);}catch{setBackupError(true);}}}>Download backup first</button>
        {backupError&&<p role="alert">Backup could not be downloaded.</p>}
      </div>}
    </>}
    <div className="modal-actions removal-actions"><button type="button" onClick={onClose}>Cancel</button>{!locked&&<button type="button" className={permanent?"danger-button":"primary-button static"} onClick={permanent?onRemove:onArchive}>{permanent?"Delete permanently":"Confirm archive"}</button>}</div>
  </ModalFrame>;
}
