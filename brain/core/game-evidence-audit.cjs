'use strict';
// Brian checks actual GitHub evidence for the owner-revision-4 candidate.
// A passing CI at a matching source SHA is technical evidence, NOT owner acceptance.
const {createHash}=require('node:crypto');
const {gitBlobSha}=require('./owner-reference-audit.cjs');
const {evaluateRuns,validSha}=require('../adapters/github-evidence.cjs');
const REQUIRED_WORKFLOWS=Object.freeze(['Owner rev4 - score upper-left and genuine last trick upper-right']);
const SHA=/^[0-9a-f]{40}$/;
function auditGameEvidence({pin,previewHtml,previewReportedSha,metadataText,metadataReportedSha,workflowRuns}={}){
 const errors=[],c=pin?.expected?.reviewCandidate;
 if(!['UAT_NOT_OWNER_APPROVED','HISTORICAL_UAT_NOT_OWNER_APPROVED'].includes(c?.status)||c?.branch!=='gh-pages'||
    !SHA.test(c?.blobSha||'')||!SHA.test(c?.sourceSha||'')||
    !SHA.test(c?.metadataBlobSha||'')||!/^[0-9a-f]{64}$/.test(c?.sha256||''))
  errors.push('Missing pinned read-only UAT candidate');
 if(typeof previewHtml!=='string'||previewHtml.length<1000||
    !SHA.test(previewReportedSha||'')||previewReportedSha!==c?.blobSha||
    gitBlobSha(previewHtml)!==previewReportedSha)
  errors.push('Candidate preview Git blob mismatch');
 const digest=typeof previewHtml==='string'?
  createHash('sha256').update(Buffer.from(previewHtml,'utf8')).digest('hex'):null;
 if(digest!==c?.sha256)errors.push('Preview SHA-256 differs from published UAT metadata');
 let meta;
 try{meta=JSON.parse(metadataText);}catch{errors.push('Invalid UAT metadata JSON');}
 if(typeof metadataText!=='string'||!SHA.test(metadataReportedSha||'')||
    metadataReportedSha!==c?.metadataBlobSha||gitBlobSha(metadataText)!==metadataReportedSha||
    meta?.sourceSha!==c?.sourceSha||meta?.sha256!==c?.sha256)
  errors.push('Preview metadata does not authenticate same source SHA');
 const staticChecks={
  exactlyThirtySeconds:previewHtml?.includes('APPROVED_TURN_MS=30000')===true,
  catalogWideClock:previewHtml?.includes('APPROVED_SIX_CLOCK_IDS=new Set(Catalog.map')===true,
  countdownRemaining:previewHtml?.includes('function approvedClockRemaining')===true,
  timerActiveSeat:previewHtml?.includes('data-turn-timer-seat')===true,
  timerSoloLabel:previewHtml?.includes('data-turn-seconds-seat')===true,
  unifiedScoreboard:previewHtml?.includes('data-approved-six-scoreboard')===true,
  trueLastTrick:previewHtml?.includes('data-last-trick-panel')===true&&
   previewHtml.includes('data-last-trick-card')===true,
  ownerRev4Marker:previewHtml?.includes('OWNER REVISION 4')===true,
  trueTrickOnlyPlaceholder:previewHtml?.includes('function lastTrickPlaceholder(s)')===true,
  lastTrickRight:/\.has-approved-score>\.last-trick-panel(?:\s*,\s*[^{}]+)?\s*\{[^}]*right:clamp/.test(previewHtml||''),
  realFourKingdoms:previewHtml?.includes('data-kingdom-number')===true
 };
 for(const [k,v] of Object.entries(staticChecks))if(!v)errors.push('Owner UI contract absent: '+k);
 const runs=Array.isArray(workflowRuns)?workflowRuns:[];
 const applicable=runs.filter(r=>r?.head_sha===c?.sourceSha&&['push','pull_request','workflow_dispatch'].includes(r.event));
 let latest=[];
 if(validSha(c?.sourceSha)){
  try{latest=evaluateRuns(applicable,REQUIRED_WORKFLOWS,c.sourceSha).evidence.map(e=>({name:e.name,runId:e.runId,headSha:e.headSha,status:e.conclusion??e.state,passed:e.state==='PASS'}));}
  catch{errors.push('Malformed workflow run list');}
 }else errors.push('Invalid workflow source SHA');
 if(latest.length!==REQUIRED_WORKFLOWS.length)errors.push('Required workflow evidence missing');
 for(const item of latest)if(!item.passed)errors.push('Required exact-source CI incomplete: '+item.name);
 const rejected=runs.filter(r=>r?.head_sha===c?.sourceSha&&r.status==='completed'&&r.conclusion==='failure')
  .map(r=>({name:r.name,runId:r.id,headSha:r.head_sha}));
 const desktop=rejected.filter(x=>x.name==='Test and build desktop');
 return {
  ok:errors.length===0,status:errors.length?'REVIEW_REQUIRED':'TECHNICAL_GATES_PASS_OWNER_REVIEW_REQUIRED',
  errors,historical:c?.status==='HISTORICAL_UAT_NOT_OWNER_APPROVED',sourceSha:c?.sourceSha||null,previewBlobSha:previewReportedSha||null,
  metadataBlobSha:metadataReportedSha||null,staticChecks,
  requiredRuns:latest,requiredPassed:latest.filter(x=>x.passed).length,
  requiredTotal:REQUIRED_WORKFLOWS.length,
  otherFailedRuns:rejected,desktopReleaseBlocked:desktop.length>0,
  browserTestsReportedInCi:latest.filter(x=>x.passed&&/browser|breakpoint|mobile|turn UAT|score upper-left/i.test(x.name)).length,
  realModelRepairPerformed:false,game07OwnerApproved:false,releaseApproved:false,
  autoMergeAuthorized:false,readOnly:true,
  note:'This is historical source-pinned GitHub CI verification, not a current preview, direct gameplay or owner signoff. Other failed runs remain visible.'
 };
}
module.exports={auditGameEvidence,REQUIRED_WORKFLOWS};
