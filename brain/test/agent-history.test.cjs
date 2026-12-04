'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {emptyHistory,checkHistory,assessHistory,saveOutcome,readHistory,evaluatePerformance}=require('../core/agent-history.cjs');
const SHA='a'.repeat(40),FIXED='c03707a4-6358-4cda-8a31-3c2aebdd43f8';
const outcome={jobId:'JOB-001',taskId:'BRIAN-008',sourceSha:SHA,status:'READY_FOR_OWNER_REVIEW',
 tests:20,modelMode:'fixture',suggestedChanges:[{path:'brain/adapters/github-evidence.cjs',before:'old old',after:'new new'}]};
function dir(){
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'brian-history-test-'));
 return {root:d,repo:fs.mkdtempSync(path.join(os.tmpdir(),'brian-repo-test-')),
  cleanup(){fs.rmSync(d,{recursive:true,force:true});fs.rmSync(this.repo,{recursive:true,force:true});}};
}
test('persisted operational memory keeps source SHA, local report and no fake GitHub evidence',()=>{
 const d=dir();
 try{
  const saved=saveOutcome({dataDir:d.root,repoRoot:d.repo,outcome,newId:()=>FIXED,now:()=> '2026-12-04T20:00:00.000Z'});
  const history=readHistory(d.root);
  assert.equal(history.records.length,1);
  assert.deepEqual(checkHistory(history),{ok:true,errors:[]});
  assert.equal(assessHistory(history,'JOB-001',SHA).reason,'ALREADY_REVIEWABLE_ON_THIS_SHA');
  const report=JSON.parse(fs.readFileSync(saved.reportPath,'utf8'));
  assert.equal(report.ownerApproved,false);
  assert.equal(report.githubWrites,false);
  assert.equal(report.paidApiCalls,0);
  const summary=evaluatePerformance(history);assert.equal(summary.byJob['JOB-001'].reviewable,1);
 }finally{d.cleanup();}
});
test('never writes history inside a checkout or accepts spoofed evidence',()=>{
 const d=dir();
 try{
  assert.throws(()=>saveOutcome({dataDir:d.repo,repoRoot:d.repo,outcome}),/outside repository/);
  const malicious={...outcome,status:'SUCCESS'};
  assert.throws(()=>saveOutcome({dataDir:d.root,repoRoot:d.repo,outcome:malicious}),/Invalid agent result/);
  assert.equal(readHistory(d.root).records.length,0);
 }finally{d.cleanup();}
});
test('prevents infinite same-source reruns after two errors',()=>{
 const history={schemaVersion:1,records:['run-a'.padEnd(40,'a'),'run-b'.padEnd(40,'b')].map((id,i)=>({
  runId:'run-'+String(i+1).padStart(36,'a'),jobId:'JOB-001',taskId:'BRIAN-008',
  sourceSha:SHA,status:'BLOCKED_RUNTIME_ERROR',tests:0,modelMode:'local',
  recordedAt:'2026-12-04T20:00:00Z',reportFile:'run-'+String(i+1).padStart(36,'a')+'.json'
 }))};
 assert.equal(assessHistory(history,'JOB-001',SHA).reason,'RETRY_LIMIT_REACHED');
});
