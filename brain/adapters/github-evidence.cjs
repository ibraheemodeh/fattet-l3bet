'use strict';
/* Read-only GitHub Actions evidence assessor. Accepts JSON input, never fetches,
 * writes to GitHub, or changes an approval flag.
 */
const SHA=/^[0-9a-f]{40}$/;
function evaluateRuns(runs,requiredNames,sha){
 if(!SHA.test(sha||''))throw Error('A full pinned 40-character source SHA is required');
 if(!Array.isArray(runs)||!Array.isArray(requiredNames)||requiredNames.length===0||requiredNames.some(x=>typeof x!=='string'||!x.trim()))
  throw Error('Provide workflow runs and a nonempty list of workflow names');
 const evidence=[];
 for(const name of [...new Set(requiredNames)]){
  const candidates=runs.filter(r=>r&&r.name===name&&r.head_sha===sha)
   // A newer run ID wins; attempts are comparable only within the same run ID.
   .sort((a,b)=>(b.id||0)-(a.id||0)|| (b.run_attempt||1)-(a.run_attempt||1));
  const r=candidates[0];
  let state='MISSING';
  if(r){
   if(r.status!=='completed')state='PENDING';
   else if(r.conclusion==='success')state='PASS';
   else if(r.conclusion==='cancelled')state='CANCELLED';
   else state='FAILED';
  }
  evidence.push({name,state,runId:r?.id||null,headSha:r?.head_sha||null,conclusion:r?.conclusion||null});
 }
 return {sourceSha:sha,accepted:evidence.every(x=>x.state==='PASS'),evidence,notice:'A passing workflow does not prove owner acceptance or full game release; verify required tests and artifact SHA separately.'};
}
function assessLearningCandidate(lesson,sourceSha,runs,requiredNames){
 if(!lesson||!SHA.test(lesson.fixSha||''))return {accepted:false,reason:'missing verified fix SHA'};
 const evidence=evaluateRuns(runs,requiredNames,sourceSha);
 if(!evidence.accepted)return {accepted:false,reason:'required CI incomplete',evidence};
 if(lesson.verified?.sourceSha!==sourceSha)return {accepted:false,reason:'lesson source SHA differs from evidence',evidence};
 return {accepted:true,reason:'workflow evidence consistent; independent test provenance and failure-before-fix still require review',evidence};
}
// The publishing workflow may be green while the public Pages branch still
// serves a PREVIOUS source commit. Never mistake Actions success for a new UI.
function assessPublishedPreview(runs,sourceSha,pagesCommitMessage){
 const gate='Tested Rules-Audit Web Preview';
 const evidence=evaluateRuns(runs,[gate],sourceSha);
 if(!evidence.accepted)return {published:false,reason:'required tested web preview workflow is not complete',evidence};
 const match=typeof pagesCommitMessage==='string'
  ?pagesCommitMessage.match(/publish\\(pages\\): tested web preview from ([0-9a-f]{40})/i)
  :null;
 if(!match)return {published:false,reason:'published Pages commit lacks trusted source SHA marker',evidence};
 if(match[1].toLowerCase()!==sourceSha)return {published:false,reason:'public Pages branch is older or different than the requested source SHA',evidence,pagesSourceSha:match[1].toLowerCase()};
 return {published:true,reason:'matching tested source SHA is recorded in public Pages commit',evidence,pagesSourceSha:sourceSha,
  notice:'Commit-message matching and workflow status do not verify live CDN propagation or owner visual approval.'};
}
module.exports={evaluateRuns,assessLearningCandidate,assessPublishedPreview};
