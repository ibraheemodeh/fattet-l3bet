'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {runFixture}=require('../core/repair-pipeline.cjs');
const {selfTestCandidate}=require('../core/sandbox-evaluate.cjs');
const SHA='f'.repeat(40);
test('complete mocked-model pipeline validates output and calls the sandbox evaluator',async()=>{
 let prompts=0,experiments=0;
 const candidate=selfTestCandidate(SHA);
 const report=await runFixture({
  root:'/virtual/workspace',sourceSha:SHA,
  provider:{kind:'fixture',async generate(prompt){
   prompts++;
   assert.equal(prompt.repository,'ibraheemodeh/fattet-l3bet');
   assert.equal(prompt.baseSha,SHA);
   assert.equal(prompt.modelInputKind,'test-fixture');
   return JSON.stringify(candidate);
  }},
  evaluator:({candidate:used,sourceSha:sha})=>{
   experiments++;assert.equal(sha,SHA);assert.deepEqual(used,candidate);
   return {status:'PASS',changedPaths:[candidate.changes[0].path],codePushed:false,prCreated:false};
  }
 });
 assert.equal(prompts,1);assert.equal(experiments,1);
 assert.equal(report.mode,'mock-model-experiment');
 assert.equal(report.modelConnected,false);
 assert.equal(report.result,'PASS');
 assert.equal(report.prCreated,false);
});
test('external model provider remains disabled irrespective of caller instructions',async()=>{
 let executed=false;
 await assert.rejects(runFixture({root:'/x',sourceSha:SHA,
  provider:{kind:'external',async generate(){executed=true;return '{}';}}}),/fixture provider only/);
 assert.equal(executed,false);
});
test('model cannot skip candidate validation and pipeline never calls evaluator on bad output',async()=>{
 let executed=false;
 await assert.rejects(runFixture({root:'/x',sourceSha:SHA,
  provider:{kind:'fixture',async generate(){return JSON.stringify({...selfTestCandidate(SHA),baseSha:'e'.repeat(40)});}},
  evaluator:()=>{executed=true;}}),/source SHA/);
 assert.equal(executed,false);
});
test('failing tests never authorize a pull request or mark the code as accepted',async()=>{
 const report=await runFixture({root:'/x',sourceSha:SHA,
  provider:{kind:'fixture',async generate(){return JSON.stringify(selfTestCandidate(SHA));}},
  evaluator:()=>({status:'FAIL',changedPaths:['brain/adapters/github-evidence.cjs'],codePushed:false,prCreated:false})});
 assert.equal(report.result,'FAIL');assert.equal(report.prCreated,false);
 assert.equal(report.approvedForMerge,false);
});
test('bad source SHA and unspecified provider fail before evaluation',async()=>{
 await assert.rejects(runFixture({root:'/x',sourceSha:'bad',
  provider:{kind:'fixture',async generate(){throw Error('should not run');}}}),/full 40-character/);
 await assert.rejects(runFixture({root:'/x',sourceSha:SHA}),/fixture provider only/);
});
