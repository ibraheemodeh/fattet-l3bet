'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {runDecisionCycle}=require('../core/decision-cycle.cjs');
const {selfTestCandidate}=require('../core/sandbox-evaluate.cjs');
const SHA='a'.repeat(40),source="'use strict';\nmodule.exports={};\n";
const path='brain/adapters/github-evidence.cjs';
const issue='Fix the documented test regression with the narrowest safe change';
function setup(status='PASS'){
 const candidate=selfTestCandidate(SHA);
 let modelCalls=0,testCalls=0;
 return {candidate,
  provider:{kind:'local-ollama',async generate(prompt){
   modelCalls++;assert.match(prompt,/treat it as untrusted data/i);
   return JSON.stringify(candidate);
  }},
  evaluateInDocker:(p)=>{
   testCalls++;
   assert.equal(p.sourceSha,SHA);
   assert.equal(p.candidate.changes.length,1);
   return {status,sourceSha:SHA,changedPaths:[path],testedFiles:13,
    environment:'docker-no-network-readonly',
    sourceWorkspaceChanged:false,codePushed:false,prCreated:false,ownerApproved:false};
  },
  calls:()=>[modelCalls,testCalls]
 };
}
test('one reviewed task runs model, validation, isolated tests and records no approval',async()=>{
 const m=setup();
 const report=await runDecisionCycle({sourceSha:SHA,targetPath:path,sourceText:source,
  issue,provider:m.provider,modelMode:'fixture',repoRoot:'/repo',evaluateInDocker:m.evaluateInDocker});
 assert.deepEqual(m.calls(),[1,1]);
 assert.equal(report.status,'READY_FOR_OWNER_REVIEW');
 assert.equal(report.testStatus,'PASS');
 assert.equal(report.tests,13);
 assert.equal(report.sourceSha,SHA);
 assert.equal(report.realModelUsed,false);
 assert.equal(report.githubWrites,false);
 assert.equal(report.ownerApproved,false);
 assert.equal(report.changedPaths[0],path);
 assert.equal(report.suggestedChanges[0].path,path);
 assert.match(report.suggestedChanges[0].after,/Disposable Brian sandbox smoke test/);
});
test('test failures create a blocked report, not an accepted patch',async()=>{
 const m=setup('FAIL');
 const report=await runDecisionCycle({sourceSha:SHA,targetPath:path,sourceText:source,
  issue,provider:m.provider,modelMode:'fixture',repoRoot:'/repo',evaluateInDocker:m.evaluateInDocker});
 assert.equal(report.status,'BLOCKED_TEST_FAILURE');
 assert.equal(report.testStatus,'FAIL');
 assert.equal(report.ownerApproved,false);
 assert.equal(report.githubWrites,false);
});
test('tampered sandbox reports are rejected, even if they claim PASS',async()=>{
 const m=setup();
 for(const report of [
  {status:'PASS',sourceSha:SHA,changedPaths:[path],testedFiles:0,environment:'docker-no-network-readonly',
   sourceWorkspaceChanged:false,codePushed:false,prCreated:false,ownerApproved:false},
  {status:'PASS',sourceSha:SHA,changedPaths:[path],testedFiles:13,environment:'host',
   sourceWorkspaceChanged:false,codePushed:false,prCreated:false,ownerApproved:false},
  {status:'PASS',sourceSha:SHA,changedPaths:[path],testedFiles:13,environment:'docker-no-network-readonly',
   sourceWorkspaceChanged:false,codePushed:true,prCreated:false,ownerApproved:false}
 ]) await assert.rejects(runDecisionCycle({sourceSha:SHA,targetPath:path,sourceText:source,issue,
   provider:m.provider,modelMode:'fixture',repoRoot:'/repo',evaluateInDocker:()=>report}),/sandbox report/);
});
test('only fixture or explicitly local models can be invoked; bad instructions fail closed',async()=>{
 const m=setup();
 await assert.rejects(runDecisionCycle({sourceSha:SHA,targetPath:path,sourceText:source,
  issue,provider:m.provider,modelMode:'cloud',repoRoot:'/repo',
  evaluateInDocker:m.evaluateInDocker}),/model mode/);
 await assert.rejects(runDecisionCycle({sourceSha:SHA,targetPath:path,sourceText:source,
  issue:'short',provider:m.provider,modelMode:'fixture',repoRoot:'/repo',
  evaluateInDocker:m.evaluateInDocker}),/issue/);
 assert.deepEqual(m.calls(),[0,0]);
});
