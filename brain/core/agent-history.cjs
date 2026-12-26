'use strict';
// Local operational memory is outside the source checkout. No GitHub writes.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const SHA=/^[a-f0-9]{40}$/;
const STATUSES=['READY_FOR_OWNER_REVIEW','BLOCKED_TEST_FAILURE','BLOCKED_MODEL_OFFLINE','BLOCKED_RUNTIME_ERROR','NO_ELIGIBLE_JOB','BLOCKED_RETRY_LIMIT'];
const ID=/^(?:JOB|BRIAN)-\d{3}$/;
function checkHistory(history){
 const errors=[];
 if(!history||typeof history!=='object'||Array.isArray(history)||
  history.schemaVersion!==1||!Array.isArray(history.records)||history.records.length>500)
  return {ok:false,errors:['Invalid agent history schema']};
 const ids=new Set();
 for(const r of history.records){
  if(!r||typeof r!=='object'||Array.isArray(r)){
   errors.push('Invalid history entry');continue;
  }
  const keys=['runId','jobId','taskId','sourceSha','status','tests','modelMode','recordedAt','reportFile'];
  if(Object.keys(r).some(k=>!keys.includes(k))||Object.keys(r).length!==keys.length)
   errors.push('Unexpected history fields');
  if(typeof r.runId!=='string'||!/^run-[a-f0-9-]{36}$/.test(r.runId)||ids.has(r.runId))
   errors.push('Invalid or duplicate run ID');
  ids.add(r.runId);
  if(!/^JOB-\d{3}$/.test(r.jobId||'')||!/^BRIAN-\d{3}$/.test(r.taskId||''))errors.push('Invalid task/job reference');
  if(!SHA.test(r.sourceSha||''))errors.push('Missing source SHA');
  if(!STATUSES.includes(r.status))errors.push('Invalid status');
  if(!Number.isInteger(r.tests)||r.tests<0||r.tests>100000||(r.status==='READY_FOR_OWNER_REVIEW'&&r.tests===0))errors.push('Invalid test count');
  if(!['local','fixture'].includes(r.modelMode))errors.push('Invalid model mode');
  if(typeof r.recordedAt!=='string'||!Number.isFinite(Date.parse(r.recordedAt)))errors.push('Invalid date');
  if(r.reportFile!==r.runId+'.json')errors.push('Invalid report filename');
 }
 return {ok:errors.length===0,errors};
}
function emptyHistory(){return {schemaVersion:1,records:[]};}
function readHistory(dataDir){
 const file=path.join(dataDir,'agent-history.json');
 if(!fs.existsSync(file))return emptyHistory();
 const stat=fs.lstatSync(file);
 if(stat.isSymbolicLink()||!stat.isFile()||stat.size>2*1024*1024)throw Error('Invalid saved agent history file');
 const value=JSON.parse(fs.readFileSync(file,'utf8'));
 const valid=checkHistory(value);
 if(!valid.ok)throw Error('Invalid saved agent history: '+valid.errors.join('; '));
 return value;
}
function assessHistory(history,jobId,sourceSha,modelMode=null){
 const v=checkHistory(history);
 if(!v.ok)throw Error('Invalid agent history');
 const matching=history.records.filter(r=>r.jobId===jobId&&r.sourceSha===sourceSha&&(modelMode===null||r.modelMode===modelMode));
 if(matching.some(r=>r.status==='READY_FOR_OWNER_REVIEW'))
  return {allowed:false,reason:'ALREADY_REVIEWABLE_ON_THIS_SHA',attempts:matching.length};
 if(matching.filter(r=>r.status==='BLOCKED_TEST_FAILURE'||r.status==='BLOCKED_RUNTIME_ERROR').length>=2)
  return {allowed:false,reason:'RETRY_LIMIT_REACHED',attempts:matching.length};
 return {allowed:true,reason:'AVAILABLE',attempts:matching.length};
}
function ensureDir(dataDir,repoRoot){
 if(typeof dataDir!=='string'||!path.isAbsolute(dataDir)||!fs.existsSync(dataDir))
  throw Error('Existing absolute data directory outside checkout required');
 const real=fs.realpathSync(dataDir);
 const repo=fs.realpathSync(repoRoot);
 if(real===repo||real.startsWith(repo+path.sep))throw Error('Refusing agent history inside repository');
 if(!fs.statSync(real).isDirectory())throw Error('Agent history location is not a directory');
 return real;
}
// SQLite holds an OS-released lock, unlike a leftover lockfile after process exit.
function acquireDataLock(root,purpose){
 if(!['history','worker'].includes(purpose))throw Error('Invalid lock purpose');
 const file=path.join(root,'agent-'+purpose+'-lock.sqlite');
 try{fs.closeSync(fs.openSync(file,'wx',0o600));}catch(e){if(e.code!=='EEXIST')throw e;}
 const stat=fs.lstatSync(file);
 if(!stat.isFile()||stat.isSymbolicLink())throw Error('Invalid local lock file');
 const db=new DatabaseSync(file);
 try{db.exec('PRAGMA busy_timeout=1000; BEGIN IMMEDIATE');}
 catch(e){db.close();throw Error('Another Brian process is active');}
 return ()=>db.close();
}
function saveOutcome({dataDir,repoRoot,outcome,now=()=>new Date().toISOString(),newId=()=>crypto.randomUUID()}){
 const root=ensureDir(dataDir,repoRoot);
 const file=path.join(root,'agent-history.json');
 const release=acquireDataLock(root,'history');
 try{
  const history=readHistory(root);
  if(!outcome||!SHA.test(outcome.sourceSha||'')||!/^JOB-\d{3}$/.test(outcome.jobId||'')||
   !/^BRIAN-\d{3}$/.test(outcome.taskId||'')||!STATUSES.includes(outcome.status)||
   !['local','fixture'].includes(outcome.modelMode)||!Number.isInteger(outcome.tests)||outcome.tests<0)
   throw Error('Invalid agent result');
  const id='run-'+newId();
  if(!/^run-[a-f0-9-]{36}$/.test(id))throw Error('Invalid local run identifier');
  const entry={runId:id,jobId:outcome.jobId,taskId:outcome.taskId,
   sourceSha:outcome.sourceSha,status:outcome.status,tests:outcome.tests,
   modelMode:outcome.modelMode,recordedAt:now(),reportFile:id+'.json'};
  const updated={schemaVersion:1,records:history.records.concat([entry])};
  const gate=checkHistory(updated);
  if(!gate.ok)throw Error('Agent history cannot be saved: '+gate.errors.join('; '));
  const reportPath=path.join(root,entry.reportFile),tempPath=path.join(root,id+'.tmp');
  const plain={...outcome,recordedAt:entry.recordedAt,runId:id,githubWrites:false,
   ownerApproved:false,paidApiCalls:0,approvedForRelease:false};
  fs.writeFileSync(reportPath,JSON.stringify(plain,null,2)+'\n',{flag:'wx',mode:0o600});
  try{
   fs.writeFileSync(tempPath,JSON.stringify(updated,null,2)+'\n',{flag:'wx',mode:0o600});
   fs.renameSync(tempPath,file);
  }finally{if(fs.existsSync(tempPath))fs.rmSync(tempPath,{force:true});}
  return {runId:id,reportPath,historyPath:file,entry};
 }finally{
  release();
 }
}
function evaluatePerformance(history){
 const v=checkHistory(history);
 if(!v.ok)throw Error('Invalid agent history');
 const byJob={},byMode={fixture:{runs:0,reviewable:0},local:{runs:0,reviewable:0}};
 for(const record of history.records){
  const j=byJob[record.jobId]||(byJob[record.jobId]={attempts:0,reviewable:0,failedTests:0,errors:0,latest:null});
  j.attempts++;byMode[record.modelMode].runs++;
  if(record.status==='READY_FOR_OWNER_REVIEW')byMode[record.modelMode].reviewable++;
  if(record.status==='READY_FOR_OWNER_REVIEW')j.reviewable++;
  if(record.status==='BLOCKED_TEST_FAILURE')j.failedTests++;
  if(record.status==='BLOCKED_RUNTIME_ERROR')j.errors++;
  j.latest=record.status;
 }
 return {totalRuns:history.records.length,byJob,byMode,
  label:'Local proposed patches reaching owner review, not accepted changes or model learning',
  automaticCodeWrites:0,paidApiCalls:0};
}
module.exports={emptyHistory,checkHistory,readHistory,assessHistory,saveOutcome,evaluatePerformance,ensureDir,acquireDataLock};
