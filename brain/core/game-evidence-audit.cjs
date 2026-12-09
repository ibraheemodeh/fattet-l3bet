'use strict';
// Brian checks actual GitHub evidence for the owner-revision-3 candidate.
// A passing CI at a matching source SHA is technical evidence, NOT owner acceptance.
const {createHash}=require('node:crypto');
const {gitBlobSha}=require('./owner-reference-audit.cjs');
const REQUIRED_WORKFLOWS=Object.freeze([
 'Owner 50-game UI — locked scoring, left last trick and 30s turn UAT',
 'All 50 Games - Theme Responsive Breakpoints',
 'All 50 Games - Dual Room Theme Native Browser Acceptance',
 'M1 All 50 Offline Mobile Geometry 320 and 390 QA',
 'Approved card tables - integrated privacy and browser acceptance',
 'Game 03 - Jawaker 400 Offline Rules and Browsers',
 'Game 04 - Current HTML Trix Complex Rules and Browsers',
 'Game 05 - Jawaker Trix Complex Partnership Offline Acceptance',
 'Game 06 - Jawaker Trix Partner Offline Acceptance',
 'Games 07 and 08 - Jawaker Offline Acceptance'
]);
const SHA=/^[0-9a-f]{40}$/;
function auditGameEvidence({pin,previewHtml,previewReportedSha,metadataText,metadataReportedSha,workflowRuns}={}){
 const errors=[],c=pin?.expected?.reviewCandidate;
 if(c?.status!=='UAT_NOT_OWNER_APPROVED'||c?.branch!=='gh-pages'||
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
  lastTrickLeft:/\.has-approved-score>\.last-trick-panel\s*\{[^}]*left:/.test(previewHtml||''),
  realFourKingdoms:previewHtml?.includes('data-kingdom-number')===true
 };
 for(const [k,v] of Object.entries(staticChecks))if(!v)errors.push('Owner UI contract absent: '+k);
 const runs=Array.isArray(workflowRuns)?workflowRuns:[];
 const applicable=runs.filter(r=>r?.head_sha===c?.sourceSha&&
  ['push','pull_request','workflow_dispatch'].includes(r.event)&&r.status==='completed');
 const latest=REQUIRED_WORKFLOWS.map(name=>{
  const options=applicable.filter(r=>r.name===name).sort((a,b)=>
   Number(b.run_number||0)-Number(a.run_number||0)||Number(b.id||0)-Number(a.id||0));
  const match=options[0]||null;
  return {name,runId:match?.id||null,headSha:match?.head_sha||null,
   status:match?.conclusion||'MISSING',passed:match?.conclusion==='success'};
 });
 for(const item of latest)if(!item.passed)errors.push('Required exact-source CI incomplete: '+item.name);
 const rejected=runs.filter(r=>r?.head_sha===c?.sourceSha&&r.status==='completed'&&r.conclusion==='failure')
  .map(r=>({name:r.name,runId:r.id,headSha:r.head_sha}));
 const desktop=rejected.filter(x=>x.name==='Test and build desktop');
 return {
  ok:errors.length===0,status:errors.length?'REVIEW_REQUIRED':'TECHNICAL_GATES_PASS_OWNER_REVIEW_REQUIRED',
  errors,sourceSha:c?.sourceSha||null,previewBlobSha:previewReportedSha||null,
  metadataBlobSha:metadataReportedSha||null,staticChecks,
  requiredRuns:latest,requiredPassed:latest.filter(x=>x.passed).length,
  requiredTotal:REQUIRED_WORKFLOWS.length,
  otherFailedRuns:rejected,desktopReleaseBlocked:desktop.length>0,
  browserTestsReportedInCi:latest.filter(x=>x.passed&&/browser|breakpoint|mobile|turn UAT/i.test(x.name)).length,
  realModelRepairPerformed:false,game07OwnerApproved:false,releaseApproved:false,
  autoMergeAuthorized:false,readOnly:true,
  note:'This is a source-pinned GitHub CI verification, not direct human gameplay or owner signoff. Other failed runs remain visible.'
 };
}
module.exports={auditGameEvidence,REQUIRED_WORKFLOWS};
