'use strict';
// One deliberate owner task -> local model (or marked fixture) -> validated patch
// -> no-network Docker experiment -> owner-review report. No GitHub writes.
const {generateLocalCandidate}=require('./local-brain.cjs');
const {evaluateInDocker:defaultDocker}=require('../adapters/docker-candidate.cjs');
async function runDecisionCycle({
 sourceSha,targetPath,sourceText,issue,provider,modelMode,repoRoot,
 evaluateInDocker=defaultDocker
}={}){
 if(modelMode!=='fixture'&&modelMode!=='local')
  throw Error('Invalid model mode: only fixture or local is supported');
 if(typeof repoRoot!=='string'||!repoRoot.trim())
  throw Error('Missing repository checkout');
 const candidate=await generateLocalCandidate({
  sourceSha,targetPath,sourceText,issue,provider
 });
 const test=await evaluateInDocker({repoRoot,sourceSha,candidate});
 if(!test||!['PASS','FAIL'].includes(test.status)||
  test.sourceSha!==sourceSha||test.environment!=='docker-no-network-readonly'||
  !Number.isInteger(test.testedFiles)||test.testedFiles<1||
  JSON.stringify(test.changedPaths)!==JSON.stringify(candidate.changes.map(c=>c.path))||
  test.sourceWorkspaceChanged!==false||test.codePushed!==false||
  test.prCreated!==false||test.ownerApproved!==false)
  throw Error('Invalid or tampered Docker sandbox report');
 return Object.freeze({
  schemaVersion:1,project:'fattet-l3bet',component:'Brian',
  task:issue,sourceSha,sourceBranch:'brain/independent-lab',
  targetPath,modelMode,realModelUsed:modelMode==='local',
  status:test.status==='PASS'?'READY_FOR_OWNER_REVIEW':'BLOCKED_TEST_FAILURE',
  testStatus:test.status,tests:test.testedFiles,
  environment:'docker-no-network-readonly',changedPaths:[targetPath],
  suggestedChanges:candidate.changes.map(c=>({path:c.path,before:c.before,after:c.after})),
  codeAppliedToOriginal:false,githubWrites:false,prCreated:false,
  ownerApproved:false,releaseAuthorized:false,
  reviewRequired:'Owner must inspect source diff and test evidence before a separately approved GitHub write.',
  limitations:'A green test is not a proof of correctness, a safe release, or self-training.'
 });
}
module.exports={runDecisionCycle};
