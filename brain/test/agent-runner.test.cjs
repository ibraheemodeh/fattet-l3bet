'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {runAgentOnce}=require('../core/agent-runner.cjs');
const config=require('../memory/agent-jobs.json');
const board=require('../memory/task-board.json');
const lessons=require('../memory/lessons.json');
const {emptyHistory}=require('../core/agent-history.cjs');
const SHA='a'.repeat(40),TARGET='brain/adapters/github-evidence.cjs',SOURCE="'use strict';\nmodule.exports={foo:true};\n";
function secureCycle(mode,status='READY_FOR_OWNER_REVIEW'){
 return {sourceSha:SHA,sourceBranch:'brain/independent-lab',modelMode:mode,
  targetPath:TARGET,status,testStatus:status==='READY_FOR_OWNER_REVIEW'?'PASS':'FAIL',
  tests:21,githubWrites:false,ownerApproved:false,codeAppliedToOriginal:false,
  prCreated:false,releaseAuthorized:false,environment:'docker-no-network-readonly',
  suggestedChanges:[{path:TARGET,before:'first old text',after:'new replacement text'}]};
}
const base=()=>({config,board,lessons,history:emptyHistory(),sourceSha:SHA,repoRoot:'/fake-repo',
 readSource:async(path)=>{assert.equal(path,TARGET);return SOURCE;},
 provider:{kind:'local-ollama',async generate(){return '{}';}}});
test('one fixture job loads verified lessons and returns review-only patch evidence',async()=>{
 let count=0;
 const r=await runAgentOnce({...base(),mode:'fixture',decision:async args=>{
  count++;
  assert.equal(args.sourceSha,SHA);assert.match(args.issue,/Prior lesson/);
  return secureCycle('fixture');
 }});
 assert.equal(count,1);assert.equal(r.tests,21);
 assert.equal(r.status,'READY_FOR_OWNER_REVIEW');assert.equal(r.githubWrites,false);
 assert.equal(r.realModelUsed,false);
});
test('live local mode must establish a specifically installed Ollama model first',async()=>{
 let touched=false;
 const out=await runAgentOnce({...base(),mode:'local',model:'qwen2.5-coder:1.5b',
  probe:async()=>({modelConnected:false,models:[]}),decision:async()=>{touched=true;}});
 assert.equal(out.status,'BLOCKED_MODEL_OFFLINE');assert.equal(touched,false);
});
test('local mode can use an installed model but still cannot approve its own patch',async()=>{
 let called=0;
 const r=await runAgentOnce({...base(),mode:'local',model:'qwen2.5-coder:1.5b',
  probe:async()=>({modelConnected:true,models:['qwen2.5-coder:1.5b']}),
  decision:async()=>{called++;return secureCycle('local','BLOCKED_TEST_FAILURE');}});
 assert.equal(called,1);assert.equal(r.status,'BLOCKED_TEST_FAILURE');
 assert.equal(r.ownerApproved,false);
});
test('spoofed evaluator verdict is never accepted as success',async()=>{
 const r=await runAgentOnce({...base(),mode:'fixture',
  decision:async()=>({...secureCycle('fixture'),githubWrites:true,ownerApproved:true})});
 assert.equal(r.status,'BLOCKED_RUNTIME_ERROR');
 assert.equal(r.githubWrites,false);
});
test('already-reviewed commit is not proposed repeatedly',async()=>{
 const h=emptyHistory();
 h.records.push({runId:'run-'+ '1'.repeat(36),jobId:'JOB-001',taskId:'BRIAN-008',
  sourceSha:SHA,status:'READY_FOR_OWNER_REVIEW',tests:20,modelMode:'fixture',
  reportFile:'run-'+ '1'.repeat(36)+'.json',recordedAt:'2026-12-04T20:00:00Z'});
 const r=await runAgentOnce({...base(),mode:'fixture',history:h});
 assert.equal(r.status,'NO_ELIGIBLE_JOB');
});
test('game branch jobs and requests are not accepted',async()=>{
 await assert.rejects(runAgentOnce({...base(),task:'GAME-002',mode:'fixture'}),/Invalid requested job/);
 await assert.rejects(runAgentOnce({...base(),task:'JOB-900',mode:'fixture'}),/not eligible/);
});

test('cannot promote wrong branch, skipped Docker, absent patch or incompatible test evidence',async()=>{
 const bad=[
  {...secureCycle('fixture'),sourceBranch:'main'},
  {...secureCycle('fixture'),environment:'host'},
  {...secureCycle('fixture'),testStatus:'FAIL'},
  {...secureCycle('fixture'),suggestedChanges:[]},
  {...secureCycle('fixture'),prCreated:true},
  {...secureCycle('fixture'),codeAppliedToOriginal:true}
 ];
 for(const mocked of bad){
  const result=await runAgentOnce({...base(),mode:'fixture',decision:async()=>mocked});
  assert.equal(result.status,'BLOCKED_RUNTIME_ERROR');
  assert.equal(result.githubWrites,false);
 }
});
