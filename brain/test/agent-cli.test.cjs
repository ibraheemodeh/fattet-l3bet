'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {parseArgs,runIteration}=require('../bin/agent.cjs');
const {emptyHistory,readHistory,saveOutcome}=require('../core/agent-history.cjs');
test('one-command CLI enforces local model, external data directory and no privileged branches',()=>{
 const dir=path.join(os.tmpdir(),'brain-data');
 assert.deepEqual(parseArgs(['--mode','fixture','--data',dir]),
  {mode:'fixture',model:null,task:'auto',data:dir,watch:false});
 assert.equal(parseArgs(['--mode','local','--model','qwen2.5-coder:1.5b','--data',dir,'--watch']).watch,true);
 for(const bad of [
  ['--mode','cloud','--data',dir],
  ['--mode','local','--data',dir],
  ['--mode','fixture','--data','relative'],
  ['--mode','fixture','--data',dir,'--model','fake'],
  ['--mode','fixture','--data',dir,'--task','GAME-002'],
  ['--mode','fixture','--data',dir,'--task','JOB-001','--task','JOB-002']
 ])assert.throws(()=>parseArgs(bad));
});
test('integrated source-pinned local iteration persists only review report outside checkout',async()=>{
 const external=fs.mkdtempSync(path.join(os.tmpdir(),'agent-data-test-'));
 const checkout=fs.mkdtempSync(path.join(os.tmpdir(),'agent-checkout-test-'));
 try{
  const opts={data:external,mode:'fixture',model:null,task:'auto'};
  const deps={snapshot:()=>({root:checkout,sha:'a'.repeat(40),readSource:async()=>'valid text'}),
   runner:async x=>({schemaVersion:1,jobId:'JOB-001',taskId:'BRIAN-008',
    sourceSha:x.sourceSha,status:'READY_FOR_OWNER_REVIEW',modelMode:'fixture',
    tests:20,githubWrites:false,ownerApproved:false}),
   localProbe:async()=>{throw Error('No model should run in fixture');}};
  const out=await runIteration(opts,deps);
  assert.equal(out.status,'READY_FOR_OWNER_REVIEW');
  assert.equal(out.persisted,true);
  assert.ok(out.reportPath.startsWith(external));
  assert.equal(readHistory(external).records.length,1);
  const saved=JSON.parse(fs.readFileSync(out.reportPath,'utf8'));
  assert.equal(saved.paidApiCalls,0);assert.equal(saved.githubWrites,false);
 }finally{fs.rmSync(external,{recursive:true,force:true});fs.rmSync(checkout,{recursive:true,force:true});}
});
test('disabled job never pretends to change code or create history',async()=>{
 const external=fs.mkdtempSync(path.join(os.tmpdir(),'agent-no-job-test-'));
 const checkout=fs.mkdtempSync(path.join(os.tmpdir(),'agent-no-job-checkout-'));
 try{
  const out=await runIteration({data:external,mode:'fixture',model:null,task:'auto'},{
   snapshot:()=>({root:checkout,sha:'a'.repeat(40),readSource:async()=>{throw Error('Not called')}}),
   runner:async()=>({status:'NO_ELIGIBLE_JOB',sourceSha:'a'.repeat(40),jobId:null,taskId:null}),
   localProbe:async()=>{throw Error('Not called')}
  });
  assert.equal(out.persisted,false);
  assert.equal(fs.existsSync(path.join(external,'agent-history.json')),false);
 }finally{fs.rmSync(external,{recursive:true,force:true});fs.rmSync(checkout,{recursive:true,force:true});}
});
