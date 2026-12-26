'use strict';
// Read-only GitHub Actions metadata assessment. Inputs are observations, never authorization.
const SHA=/^[0-9a-f]{40}$/;
const validSha=s=>typeof s==='string'&&SHA.test(s)&&!/^0{40}$/.test(s);
const positive=n=>Number.isSafeInteger(n)&&n>0;
const pending=new Set(['queued','in_progress','requested','waiting','pending']);
const completed=new Set(['success','failure','cancelled','skipped','neutral','timed_out','action_required','stale','startup_failure']);
const events=new Set(['push','pull_request','workflow_dispatch','schedule']);
function validRun(r,branch){
 return positive(r.id)&&(r.run_attempt===undefined||positive(r.run_attempt))&&
  (branch===undefined||(r.head_branch===branch&&events.has(r.event)))&&
  (r.status==='completed'?completed.has(r.conclusion):pending.has(r.status)&&r.conclusion==null);
}
function evaluateRuns(runs,requiredNames,sha,{branch}={}){
 if(!validSha(sha))throw Error('A full pinned 40-character source SHA is required');
 if(!Array.isArray(runs)||runs.length>1000||!Array.isArray(requiredNames)||requiredNames.length===0||
  requiredNames.some(x=>typeof x!=='string'||!x.trim())||new Set(requiredNames).size!==requiredNames.length)
  throw Error('Provide workflow runs and a nonempty list of distinct workflow names');
 const evidence=[];
 for(const name of requiredNames){
  const candidates=runs.filter(r=>r&&r.name===name&&r.head_sha===sha&&(branch===undefined||r.head_branch===branch));
  let state='MISSING',r=null,reason=null;
  const invalid=candidates.some(x=>!validRun(x,branch));
  // A duplicate observation of one run+attempt must not disagree with itself.
  const seen=new Map();let conflict=false;
  for(const x of candidates){
   const k=String(x.id)+':'+String(x.run_attempt??1),v=JSON.stringify([x.status,x.conclusion??null]);
   if(seen.has(k)&&seen.get(k)!==v)conflict=true;
   seen.set(k,v);
  }
  if(invalid||conflict){state='INVALID';reason='Missing, malformed or contradictory workflow metadata';}
  else if(candidates.length){
   r=candidates.sort((a,b)=>b.id-a.id||(b.run_attempt??1)-(a.run_attempt??1))[0];
   state=r.status!=='completed'?'PENDING':r.conclusion==='success'?'PASS':r.conclusion==='cancelled'?'CANCELLED':'FAILED';
  }
  evidence.push({name,state,runId:r?.id??null,headSha:state==='MISSING'?null:sha,conclusion:r?.conclusion??null,
   ...(reason?{reason}:{})});
 }
 return {sourceSha:sha,accepted:evidence.every(x=>x.state==='PASS'),evidence,
  notice:'Workflow metadata is not owner acceptance or release proof; independently verify test and artifact evidence.'};
}
function assessLearningCandidate(lesson,sourceSha,runs,requiredNames){
 if(!lesson||!validSha(lesson.fixSha)||lesson.fixSha!==sourceSha)
  return {accepted:false,reason:'Fix source SHA differs from exact tested evidence'};
 const evidence=evaluateRuns(runs,requiredNames,sourceSha);
 if(!evidence.accepted)return {accepted:false,reason:'required CI incomplete',evidence};
 if(lesson.verified?.sourceSha!==sourceSha)return {accepted:false,reason:'lesson source SHA differs from evidence',evidence};
 return {accepted:true,reason:'Exact workflow metadata consistent; independent failure-before-fix and test provenance still require review',evidence};
}
// A commit marker is a preliminary observation, not independent proof of live publication.
function assessPublishedPreview(runs,sourceSha,pagesCommitMessage){
 const gate='Tested Rules-Audit Web Preview',evidence=evaluateRuns(runs,[gate],sourceSha);
 if(!evidence.accepted)return {published:false,markerMatches:false,reason:'required tested web preview workflow is not complete',evidence};
 const subject=typeof pagesCommitMessage==='string'?pagesCommitMessage.split('\n')[0].trim():'';
 const match=/^publish\(pages\): tested web preview from ([0-9a-f]{40})$/i.exec(subject);
 if(!match)return {published:false,markerMatches:false,reason:'published Pages commit lacks exact source SHA marker',evidence};
 const matches=match[1].toLowerCase()===sourceSha;
 return {published:false,markerMatches:matches,reason:matches?'Exact marker matches; live artifact publication requires independent byte verification':'public Pages branch is older or different than the requested source SHA',
  evidence,pagesSourceSha:match[1].toLowerCase(),notice:'The commit-message marker alone cannot prove publication or owner visual approval.'};
}
module.exports={evaluateRuns,assessLearningCandidate,assessPublishedPreview,validSha,positive};
