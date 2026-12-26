'use strict';
// Explicit local read-only endpoints. No write, paid API, model inference or credentials to browser.
const {readMemory}=require('./operations.cjs');
const {buildOverview}=require('../core/overview.cjs');
const {inspect}=require('./free-ai-check.cjs');
const {auditGithub}=require('../adapters/github-live.cjs');
const {normalizeAudit}=require('../core/audit-snapshot.cjs');
const {loadPin}=require('../core/owner-reference-audit.cjs');
const {REQUIRED_WORKFLOWS}=require('../core/game-evidence-audit.cjs');
const {positive}=require('../adapters/github-evidence.cjs');
const {run:verifyOwnerRevision}=require('./owner-reference-audit.cjs');
const {run:verifyGameEvidence}=require('./game-evidence-audit.cjs');
const {summary}=require('../team/summary.cjs');
const ROUTES=new Set(['/api/worker','/api/team','/api/overview','/api/model','/api/github','/api/owner-uat']);
function json(response,code,data){
 response.setHeader('Cache-Control','no-store');
 response.setHeader('X-Content-Type-Options','nosniff');
 response.setHeader('Referrer-Policy','no-referrer');
 response.setHeader('Content-Security-Policy',"default-src 'none'");
 response.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});
 response.end(JSON.stringify(data));
}
function safeGithub(snapshot){
 const checked=normalizeAudit(snapshot);
 return {status:checked.accepted===true?'REQUIRED_CI_PASS':'REVIEW_REQUIRED',
  checkedAt:snapshot.checkedAt||null,readOnly:true,
  branches:checked.branches.map(b=>({
   branch:b.branch,headSha:b.headSha,
   evidence:(b.evidence||[]).map(e=>({name:e.name,state:e.state,headSha:e.headSha}))
  })),
  notice:'Observed required CI only. Not approval of any game, branch write or release.'};
}
async function apiResponse(request,response,{
 memory=readMemory,audit=auditGithub,probe=inspect,ownerGate=verifyOwnerRevision,
 gameGate=verifyGameEvidence,token=''
}={}){
 const pathname=String(request.url||'').split('?')[0];
 if(!ROUTES.has(pathname))return false;
 if(request.method!=='GET'){
  json(response,405,{status:'METHOD_NOT_ALLOWED'});return true;
 }
 // Browsers must use the actual loopback hostname, not attacker-controlled DNS aliases.
 if(!['127.0.0.1:8765','localhost:8765'].includes(request.headers?.host)){
  json(response,403,{status:'LOCAL_ONLY'});return true;
 }
 try{
  if(pathname==='/api/worker'){
   let head=null;try{head=require('./team.cjs').source();}catch{}
   json(response,200,{latest:require('../v3/engine.cjs').latest(undefined,head),readOnly:true});
  }else if(pathname==='/api/team'){
   json(response,200,{pilot:summary('pilot'),assessment:summary('assessment')});
  }else if(pathname==='/api/overview'){
   const report=buildOverview(memory());
   json(response,200,report);
  }else if(pathname==='/api/model'){
   const status=await probe();
   // No remote target is configurable through this endpoint.
   if(!status||typeof status.modelConnected!=='boolean'||status.paidApiCalls!==0||
    !['READY','OFFLINE','NO_MODELS','UNAVAILABLE'].includes(status.status)||
    (status.modelConnected!==(status.status==='READY'))||
    (status.modelConnected&&(!Array.isArray(status.models)||!status.models.length||!status.models.every(require('../adapters/local-registry.cjs').localName))))
    throw Error('Invalid local model probe');
   json(response,200,{status:status.status,modelConnected:status.modelConnected,paidApiCalls:0,models:Array.isArray(status.models)?status.models.filter(n=>require('../adapters/local-registry.cjs').localName(n)):[]});
  }else if(pathname==='/api/github'){
   const report=await audit({token});
   json(response,200,safeGithub(report));
  }else{
   const [owner,game]=await Promise.all([ownerGate({token}),gameGate({token})]);
   if(owner?.readOnly!==true||game?.readOnly!==true||typeof owner.ok!=='boolean'||
    typeof game.ok!=='boolean'||typeof game.sourceSha!=='string'||
    !Array.isArray(game.requiredRuns))throw Error('Untrusted owner UAT evidence');
   const pin=loadPin(),x=pin.expected;
   const referenceVerified=owner.ok&&owner.finalTarneebVerified===true&&owner.verifiedFinalCopies===3&&
     owner.observedBlobSha===pin.sourceBlobSha&&owner.finalTarneebBlobSha===x.finalTarneeb.blobSha&&owner.revision===5;
   const historicalVerified=game.ok&&game.historical===true&&game.sourceSha===x.reviewCandidate.sourceSha&&
     game.requiredPassed===REQUIRED_WORKFLOWS.length&&game.requiredTotal===REQUIRED_WORKFLOWS.length&&
     game.requiredRuns.length===REQUIRED_WORKFLOWS.length&&REQUIRED_WORKFLOWS.every(name=>game.requiredRuns.filter(r=>r?.name===name&&r.passed===true&&r.headSha===game.sourceSha&&positive(r.runId)).length===1);
   const verified=referenceVerified&&historicalVerified;
   json(response,200,{
    status:verified?'REFERENCE_VERIFIED_HISTORICAL_EVIDENCE_PASS':'REVIEW_REQUIRED',
    ownerReferenceVerified:referenceVerified,revision:referenceVerified?owner.revision:null,finalTarneebVerified:referenceVerified,ownerTurnSeconds:30,
    lastTrickPosition:'RIGHT_FOR_TRUE_TRICK_GAMES',
    approvedOfflineGames:referenceVerified?6:null,nextGameAwaitingOwner:7,
    candidateSourceSha:game.sourceSha,candidateHistorical:game.historical===true,
    browserGateRuns:{passed:game.requiredPassed,total:game.requiredTotal},
    requiredCi:game.requiredRuns.map(x=>({name:x.name,passed:x.passed,runId:x.runId})),
    desktopReleaseBlocked:game.desktopReleaseBlocked===true,
    otherFailedWorkflows:(game.otherFailedRuns||[]).map(x=>({name:x.name,runId:x.runId})),
    errors:[...(owner.errors||[]),...(game.errors||[])],
    ownerApproved:false,releaseApproved:false,automaticMerge:false,readOnly:true,
    notice:'On-demand source-pinned evidence check only; no scheduled activity, game modification or owner approval.'
   });
  }
 }catch{
  // Never echo exception messages: network errors could contain local data.
  json(response,503,{status:'UNAVAILABLE',verified:false,
   message:'Read-only status could not be verified.'});
 }
 return true;
}
module.exports={apiResponse,safeGithub,ROUTES};
