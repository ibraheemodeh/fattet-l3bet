'use strict';
// History from recorded attempts: URL-shaped evidence is NOT live verification.
const {validSha}=require('../adapters/github-evidence.cjs');
const URL=/^https:\/\/github\.com\/ibraheemodeh\/fattet-l3bet\/actions\/runs\/[1-9][0-9]*$/;
const BRANCHES=['brain/independent-lab','feature/rules-audit-50-20261126'];
function validateAttempts(memory){
 const errors=[];
 if(!memory||typeof memory!=='object'||Array.isArray(memory)||
  memory.schemaVersion!==1||!Array.isArray(memory.attempts)||memory.attempts.length>500)
  return {ok:false,errors:['invalid attempt ledger schema']};
 const ids=new Set(),proofs=new Set();
 for(const a of memory.attempts){
  if(!a||typeof a!=='object'||Array.isArray(a)){
   errors.push('invalid attempt');continue;
  }
  const keys=['id','taskId','branch','sourceSha','ciRun','result','recordedAt','note'];
  if(Object.keys(a).some(k=>!keys.includes(k))||Object.keys(a).length!==keys.length)
   errors.push('unexpected attempt field');
  if(typeof a.id!=='string'||!/^ATT-[0-9]{4}$/.test(a.id)||ids.has(a.id))
   errors.push('missing or duplicate attempt ID');
  ids.add(a.id);
  if(typeof a.taskId!=='string'||!/^(?:GAME|BRIAN)-\d{3}$/.test(a.taskId))
   errors.push('invalid task');
  if(!BRANCHES.includes(a.branch)||a.branch!==(typeof a.taskId==='string'&&a.taskId.startsWith('GAME-')?BRANCHES[1]:BRANCHES[0]))
   errors.push('task branch mismatch');
  if(!validSha(a.sourceSha))errors.push('invalid SHA');
  if(!URL.test(a.ciRun||''))errors.push('invalid workflow URL');
  const evidenceKey=JSON.stringify([a.taskId,a.branch,a.sourceSha,a.ciRun]);
  if(proofs.has(evidenceKey))errors.push('duplicate attempt evidence');
  proofs.add(evidenceKey);
  if(!['PASS','FAIL'].includes(a.result))errors.push('invalid result');
  if(typeof a.recordedAt!=='string'||!/^20\d{2}-\d{2}-\d{2}T/.test(a.recordedAt)||
   !Number.isFinite(Date.parse(a.recordedAt)))errors.push('invalid timestamp');
  if(typeof a.note!=='string'||a.note.trim().length<12||a.note.length>500)
   errors.push('missing recorded reasoning');
 }
 return {ok:errors.length===0,errors};
}
function scorecard(memory){
 const v=validateAttempts(memory);
 if(!v.ok)throw Error('Invalid attempt ledger: '+v.errors.join('; '));
 const byTask={};
 for(const a of memory.attempts.slice().sort((a,b)=>Date.parse(a.recordedAt)-Date.parse(b.recordedAt)||a.id.localeCompare(b.id))){
  const x=byTask[a.taskId]||(byTask[a.taskId]={attempts:0,passes:0,failures:0,latestRecordedResult:null});
  x.attempts++;if(a.result==='PASS')x.passes++;else x.failures++;
  x.latestRecordedResult=a.result;
 }
 const attempted=memory.attempts.length;
 const passes=memory.attempts.filter(x=>x.result==='PASS').length;
 const repeatedFailures=Object.entries(byTask).filter(([,x])=>x.failures>=2)
  .map(([taskId,x])=>({taskId,failures:x.failures,
   recommendation:'Investigate recurring regression before proposing another change'}));
 return {attempts:attempted,recordedPasses:passes,recordedFailures:attempted-passes,
  recordedPassRatePercent:attempted?Math.round(100*passes/attempted):null,
  byTask,repeatedFailures,externalEvidenceVerified:false,
  notice:'Only a recorded history. This does not independently verify GitHub results, owner approval, or model self-training.'};
}
module.exports={validateAttempts,scorecard};
