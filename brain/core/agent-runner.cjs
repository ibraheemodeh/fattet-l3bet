'use strict';
// One Brain coding task per pass. All suggested changes are quarantined for owner review.
const {readyJobs}=require('./agent-queue.cjs');
const {adviceForTask}=require('./lesson-search.cjs');
const {assessHistory}=require('./agent-history.cjs');
const {runDecisionCycle}=require('./decision-cycle.cjs');
const SHA=/^[0-9a-f]{40}$/;
async function runAgentOnce({config,board,lessons,history,sourceSha,repoRoot,
 mode='local',model=null,task='auto',readSource,provider=null,probe=null,
 decision=runDecisionCycle}={}){
 if(!SHA.test(sourceSha||'')||typeof repoRoot!=='string'||!repoRoot.trim())
  throw Error('Agent requires a pinned source SHA and checkout');
 if(!['local','fixture'].includes(mode)||typeof readSource!=='function'||
  typeof decision!=='function')
  throw Error('Invalid agent mode or execution boundary');
 if(!history||!Array.isArray(history.records))throw Error('Missing persistent history');
 const available=readyJobs({config,board,lessons});
 if(task!=='auto'&&!/^JOB-\d{3}$/.test(task||''))throw Error('Invalid requested job');
 const queue=task==='auto'?available:available.filter(j=>j.id===task);
 if(task!=='auto'&&!queue.length)throw Error('Requested job is not eligible');
 const job=queue.find(j=>assessHistory(history,j.id,sourceSha,mode).allowed);
 if(!job)return {schemaVersion:1,status:'NO_ELIGIBLE_JOB',sourceSha,
  githubWrites:false,paidApiCalls:0,ownerApproved:false,taskId:null,jobId:null,
  message:'No eligible Brain job is pending on this source SHA.'};
 const baseResult={schemaVersion:1,jobId:job.id,taskId:job.taskId,
  targetPath:job.targetPath,sourceSha,sourceBranch:'brain/independent-lab',
  modelMode:mode,tests:0,githubWrites:false,paidApiCalls:0,ownerApproved:false,
  releaseAuthorized:false};
 if(mode==='local'){
  if(typeof model!=='string'||!model.trim()||!provider||provider.kind!=='local-ollama'||
   typeof provider.generate!=='function'||typeof probe!=='function')
   throw Error('Explicit local model and probe required');
  let availableModels;
  try{availableModels=await probe();}
  catch{return {...baseResult,status:'BLOCKED_MODEL_OFFLINE',reason:'LOCAL_MODEL_UNAVAILABLE'};}
  if(!availableModels||availableModels.modelConnected!==true||
   !Array.isArray(availableModels.models)||!availableModels.models.includes(model))
   return {...baseResult,status:'BLOCKED_MODEL_OFFLINE',reason:'LOCAL_MODEL_NOT_PRESENT'};
 }
 if(mode==='fixture'&&(job.targetPath!=='brain/adapters/github-evidence.cjs'||
  !provider||provider.kind!=='local-ollama'))
  throw Error('Fixture is valid only for the fixed smoke-test target');
 const sourceText=await readSource(job.targetPath);
 if(typeof sourceText!=='string'||sourceText.length<10||sourceText.length>12000)
  return {...baseResult,status:'BLOCKED_RUNTIME_ERROR',reason:'INVALID_SOURCE_FILE'};
 const item=board.tasks.find(t=>t.id===job.taskId);
 const prior=adviceForTask(item,lessons,2);
 const links=prior.direct.map(l=>'Prior lesson '+l.lessonId+': '+l.reuseCheck);
 const issue=(job.issue+'\n'+links.join('\n')).slice(0,1900);
 try{
  const cycle=await decision({sourceSha,sourceText,targetPath:job.targetPath,
   issue,provider,modelMode:mode,repoRoot});
  if(!cycle||cycle.sourceSha!==sourceSha||cycle.targetPath!==job.targetPath||
   !['READY_FOR_OWNER_REVIEW','BLOCKED_TEST_FAILURE'].includes(cycle.status)||
   cycle.githubWrites!==false||cycle.ownerApproved!==false||
   cycle.sourceBranch!=='brain/independent-lab'||
   cycle.modelMode!==mode||
   cycle.environment!=='docker-no-network-readonly'||
   cycle.codeAppliedToOriginal!==false||cycle.prCreated!==false||
   cycle.releaseAuthorized!==false||
   cycle.testStatus!==(cycle.status==='READY_FOR_OWNER_REVIEW'?'PASS':'FAIL')||
   !Array.isArray(cycle.suggestedChanges)||cycle.suggestedChanges.length!==1||
   cycle.suggestedChanges[0]?.path!==job.targetPath||
   typeof cycle.suggestedChanges[0]?.before!=='string'||
   typeof cycle.suggestedChanges[0]?.after!=='string'||
   !Number.isInteger(cycle.tests)||cycle.tests<1)
   throw Error('Untrusted evaluator result');
  return {...baseResult,status:cycle.status,tests:cycle.tests,
   suggestedChanges:cycle.suggestedChanges||[],sandbox:cycle.environment,
   realModelUsed:mode==='local',
   reviewRequired:'Only a separately authenticated owner-reviewed process may write a change.',
   result:'Safe sandbox outcome; it is not approved, merged, deployed, or a trained model.'};
 }catch{
  return {...baseResult,status:'BLOCKED_RUNTIME_ERROR',
   reason:'MODEL_OR_SANDBOX_FAILED',tests:0,
   reviewRequired:'Inspect local logs and rerun under explicitly approved guardrails.'};
 }
}
module.exports={runAgentOnce};
