'use strict';
// Owner approvals are authoritative only when their exact Git blob is verified.
// This module reads data and refuses stale pins; it does not change game code.
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const PIN_PATH=path.join(__dirname,'..','memory','owner-reference-pin.json');
const REPO='ibraheemodeh/fattet-l3bet';
const BRANCH='owner/approved-game-reference-20261208';
const SOURCE='docs/OWNER_APPROVAL_50_GAMES.json';
const {validSha}=require('../adapters/github-evidence.cjs');
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function loadPin(filename=PIN_PATH){
 return JSON.parse(fs.readFileSync(filename,'utf8'));
}
function gitBlobSha(value){
 if(typeof value!=='string')throw Error('Owner document must be UTF-8 text');
 const bytes=Buffer.from(value,'utf8');
 return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
}
function validatePin(pin){
 const errors=[];
 if(!pin||typeof pin!=='object'||Array.isArray(pin))return ['Missing owner reference pin'];
 if(pin.schemaVersion!==1)errors.push('Unsupported owner reference pin schema');
 if(pin.repository!==REPO||pin.sourceBranch!==BRANCH||pin.sourcePath!==SOURCE)
  errors.push('Unexpected owner reference location');
 if(!validSha(pin.sourceBlobSha))errors.push('Invalid pinned Git blob SHA');
 if(pin.scope!=='owner-offline-web-approval-only')errors.push('Incorrect approval scope');
 const x=pin.expected;
 if(!x||x.totalGames!==50||x.networkApproved!==0)errors.push('Unsafe owner count or network scope');
 if(!Array.isArray(x?.approvedOfflineGames)||x.approvedOfflineGames.length!==6||
  x.approvedOfflineGames.some((n,i)=>n!==i+1)||
  x.nextUnapprovedGame!==x.approvedOfflineGames.length+1)
  errors.push('Invalid sequential approval gate');
 if(!Array.isArray(x?.mandatorySharedDecisionIds)||
  ['SH-06','SH-07','SH-08','SH-09','SH-10','SH-11'].some(id=>!x.mandatorySharedDecisionIds.includes(id)))
  errors.push('Missing required frozen UI decisions');
 const lock=x?.latestApprovalLock;
 if(lock?.revision!==5||lock?.branch!==BRANCH||
  lock?.path!=='docs/approval-locks/0005.json'||!validSha(lock?.blobSha))
  errors.push('Missing immutable owner register revision 5 pin');
 const h3=x?.historicalRevision3;
 if(!validSha(h3?.sourceBlobSha)||h3?.lock?.revision!==3||h3.lock.branch!==BRANCH||
  h3.lock.path!=='docs/approval-locks/0003.json'||!validSha(h3.lock.blobSha)||
  typeof h3?.ownerSharedDecisionTexts?.['SH-06']!=='string')
  errors.push('Missing historical revision 3 pin');
 const h=x?.historicalRevision4;
 if(!validSha(h?.sourceBlobSha)||h?.lock?.revision!==4||h.lock.branch!==BRANCH||
  h.lock.path!=='docs/approval-locks/0004.json'||!validSha(h.lock.blobSha)||
  !validSha(h.approvedWebBaselineBlobSha))
  errors.push('Missing historical revision 4 pin');
 const f=x?.finalTarneeb;
 if(f?.decisionDate!=='2026-12-11'||f?.scope!=='FINAL_APPROVED_LOCKED_2026_12_11'||
  f?.document?.branch!=='main'||f?.document?.path!=='docs/TARNEEB_FINAL_LOCK_20261211.md'||
  !validSha(f?.document?.blobSha)||!validSha(f?.blobSha)||
  f?.blobSha!==x?.approvedWebBaselineBlobSha||x?.approvedWebBaselineBranch!=='gh-pages'||
  x?.approvedWebBaselinePath!=='index.html'||
  JSON.stringify(f?.artifacts)!==JSON.stringify([
   {branch:'main',path:'releases/tarneeb-final-approved-20261211.html'},
   {branch:'gh-pages',path:'tarneeb-final-approved-20261211.html'},{branch:'gh-pages',path:'index.html'}
  ]))errors.push('Invalid December 11 final Tarneeb reference');
 const texts=x?.ownerSharedDecisionTexts;
 if(!object(texts)||Object.keys(texts).sort().join('|')!=='SH-06|SH-07|SH-10'||
  ['SH-06','SH-07','SH-10'].some(id=>typeof texts[id]!=='string')||
  !texts['SH-06']?.includes('أعلى يمين الطاولة')||
  !texts['SH-07']?.includes('أعلى يسار الطاولة')||
  !texts['SH-10']?.includes('30 ثانية')||
  !texts['SH-10']?.includes('جميع الألعاب الخمسين'))
  errors.push('Current owner decision contract missing 30s / score left / genuine trick right');
 const candidate=x?.reviewCandidate;
 if(!['UAT_NOT_OWNER_APPROVED','HISTORICAL_UAT_NOT_OWNER_APPROVED'].includes(candidate?.status)||candidate?.branch!=='gh-pages'||
  candidate?.path!=='preview/owner-score-left-trick-right-20261209.html'||
  !validSha(candidate?.blobSha)||!validSha(candidate?.sourceSha)||
  typeof candidate?.sha256!=='string'||!/^[a-f0-9]{64}$/.test(candidate.sha256)||/^0{64}$/.test(candidate.sha256)||
  candidate?.metadataPath!=='preview/owner-score-left-trick-right-20261209.meta.json'||
  !validSha(candidate?.metadataBlobSha))
  errors.push('Current game preview UAT source not pinned safely');
 if(pin.safeguards?.neverInferApprovalFromCi!==true||
  pin.safeguards?.neverEditOwnerSourceFromBrain!==true||
  pin.safeguards?.neverEditMain!==true||
  pin.safeguards?.changedSourcePolicy!=='STOP_AND_REQUIRE_OWNER_REFERENCE_REVIEW')
  errors.push('Unsafe Brain permissions or change policy');
 return errors;
}
function auditOwnerReference({pin,content,reportedSha}={}){
 const errors=validatePin(pin);
 let document=null,derivedSha=null;
 if(typeof content!=='string'||typeof reportedSha!=='string'||!validSha(reportedSha))
  errors.push('Missing source text or GitHub blob SHA');
 else {
  derivedSha=gitBlobSha(content);
  if(derivedSha!==reportedSha)errors.push('GitHub blob SHA does not match decoded content');
  if(reportedSha!==pin?.sourceBlobSha)errors.push('Owner source changed since pin; review required');
  try{document=JSON.parse(content);}catch{errors.push('Invalid owner reference JSON');}
 }
 if(!object(document))errors.push('Owner reference must be a JSON object');
 if(object(document)){
  if(document.schema!=='fattet-l3bet.owner-game-approvals'||
   document.canonicalRepo!==REPO||document.referenceBranch!==BRANCH)
   errors.push('Wrong authority document or branch');
  if(document.governance?.technicalEvidenceNotOwnerApproval!==true)
   errors.push('Engineering tests must not be treated as owner approval');
  const games=document.games;
  if(!Array.isArray(games)||games.length!==50)errors.push('Owner document must include all 50 games');
  else {
   const approved=[];
   for(let i=0;i<50;i++){
    const game=games[i];
    if(!object(game)||game.number!==i+1||!object(game.ownerApproval)){errors.push('Invalid game sequence or approval data at '+(i+1));continue;}
    if(game.ownerApproval.status==='APPROVED_OFFLINE_WEB'){
     approved.push(game.number);
     if(game.ownerApproval.locked!==true||game.ownerApproval.scope!=='WEB_OFFLINE_WITH_BOTS_ONLY')
      errors.push('Approved game is not frozen for local web: '+game.number);
    }else if(game.ownerApproval.locked!==false)errors.push('Unapproved game marked locked: '+game.number);
   }
   if(JSON.stringify(approved)!==JSON.stringify(pin?.expected?.approvedOfflineGames))
    errors.push('Human approvals differ from the pinned list');
   const next=pin?.expected?.nextUnapprovedGame;
   if(games[next-1]?.ownerApproval?.status!=='IN_PROGRESS_OWNER_UAT')
    errors.push('Next game must still be pending owner acceptance');
   const counts=document.counts;
   if(!counts||counts.total!==50||
    counts.approvedByOwnerOffline!==approved.length||
    counts.awaitingOwner!==50-approved.length||counts.networkApproved!==0)
    errors.push('Approval counts or network approval changed');
  }
  const shared=document.sharedDecisions;
  if(!Array.isArray(shared))errors.push('Missing shared owner decisions');
  else for(const id of Array.isArray(pin?.expected?.mandatorySharedDecisionIds)?pin.expected.mandatorySharedDecisionIds:[]){
   const found=shared.filter(x=>x?.id===id);
   if(found.length!==1||typeof found[0].text!=='string'||found[0].text.length<24||
    (Object.hasOwn(pin?.expected?.ownerSharedDecisionTexts||{},id)&&
     found[0].text!==pin.expected.ownerSharedDecisionTexts[id]))
    errors.push('Missing or duplicate frozen decision '+id);
  }
 }
 return {
  ok:errors.length===0,
  status:errors.length===0?'VERIFIED_OWNER_REFERENCE':'REVIEW_REQUIRED',
  errors,
  repository:REPO,sourceBranch:BRANCH,
  expectedBlobSha:pin?.sourceBlobSha||null,observedBlobSha:derivedSha,
  approvedGames:errors.length===0?[...pin.expected.approvedOfflineGames]:[],
  nextGame:errors.length===0?pin.expected.nextUnapprovedGame:null,
  networkApproved:errors.length===0?0:null,
  readOnly:true,
  note:'Owner data only; this is not proof of HTML behavior, CI, a release, or model self-training.'
 };
}
module.exports={loadPin,gitBlobSha,validatePin,auditOwnerReference};
