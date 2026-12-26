'use strict';
// Read-only, exact-SHA owner decision gate. CI on Brain cannot rewrite owner locks.
const {gitBlobSha}=require('./owner-reference-audit.cjs');
const {validSha}=require('../adapters/github-evidence.cjs');
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const IDS=['SH-06','SH-07','SH-10'];
const compare=x=>JSON.stringify(x);
function auditRevision3({pin,ownerText,ownerReportedSha,lockText,lockReportedSha}={}){
 const errors=[];
 const expected=pin?.expected?.latestApprovalLock;
 const digest=(content,sha,known,label)=>{
  if(typeof content!=='string'||!validSha(sha)||!validSha(known)||
    sha!==known||gitBlobSha(content)!==sha)errors.push('Untrusted '+label+' Git blob');
 };
 digest(ownerText,ownerReportedSha,pin?.sourceBlobSha,'canonical owner reference');
 digest(lockText,lockReportedSha,expected?.blobSha,'owner revision 0003');
 let doc,lock;
 try{doc=JSON.parse(ownerText);}catch{errors.push('Invalid owner reference JSON');}
 try{lock=JSON.parse(lockText);}catch{errors.push('Invalid immutable lock JSON');}
 if(expected?.revision!==3||expected?.path!=='docs/approval-locks/0003.json'||
  expected?.branch!=='owner/approved-game-reference-20261208')
  errors.push('Unexpected revision 3 authority');
 if(!object(doc)||!object(lock))errors.push('Owner reference and immutable lock must be objects');
 if(object(lock)){
  if(lock.schema!=='fattet-l3bet.owner-approval-lock'||lock.revision!==3||lock.count!==6||
   lock.authority?.type!=='explicit-owner-decision-append-only'||
   lock.authority?.ownerDecisionDate!=='2026-12-08'||
   typeof lock.authority?.ownerQuote!=='string'||
   !lock.authority.ownerQuote.includes('30 ثانيه')||
   !lock.authority.ownerQuote.includes('على يسار')||
   !lock.authority.ownerQuote.includes('جدول النتائج')||
   !Array.isArray(lock.authority?.changedFields)||
   !IDS.every(id=>lock.authority.changedFields.includes('sharedDecisions:'+id)))
   errors.push('Owner decision and exact approved change scope not recorded');
 }
 if(object(lock)&&object(doc)){
  for(const id of IDS){
   const a=Array.isArray(lock.sharedDecisions)?lock.sharedDecisions.filter(x=>x?.id===id):[];
   const b=Array.isArray(doc.sharedDecisions)?doc.sharedDecisions.filter(x=>x?.id===id):[];
   if(a.length!==1||b.length!==1||
    a[0].text!==pin?.expected?.ownerSharedDecisionTexts?.[id]||
    b[0].text!==a[0].text)errors.push('Owner shared decision drift: '+id);
  }
  if(compare(lock.sharedDecisions)!==compare(doc.sharedDecisions))
   errors.push('Shared decisions differ from the latest immutable lock');
  const approved=Array.isArray(doc.games)?doc.games.filter(g=>g?.ownerApproval?.locked):[];
  const locked=Array.isArray(lock.approvedGames)?lock.approvedGames:[];
  if(approved.length!==6||locked.length!==6||doc.counts?.networkApproved!==0)
   errors.push('Approval count drift from six offline games');
  else for(let i=0;i<6;i++){
   const {number,id,ownerApproval,frozenDecisions,inheritedSharedDecisions}=approved[i];
   if(compare({number,id,ownerApproval,frozenDecisions,inheritedSharedDecisions})!==compare(locked[i]))
    errors.push('Owner Game0'+(i+1)+' approval content diverged from append-only lock');
  }
 }
 return {ok:errors.length===0,status:errors.length?'BLOCKED_OWNER_DECISION_DRIFT':'VERIFIED_OWNER_REVISION_3',
  errors,ownerBlobSha:ownerReportedSha||null,lockBlobSha:lockReportedSha||null,
  thirtySecondDecisionFromOwner:errors.length===0,ownerApprovedOfflineGames:errors.length===0?6:null,
  all50GamesApproved:false,readOnly:true,
  note:'Only the latest explicit owner decision is authoritative; previous append-only locks remain historical.'};
}
module.exports={auditRevision3};
