'use strict';
// The approval register remains append-only; the later frozen Tarneeb document is a separate authority.
const {gitBlobSha,validatePin}=require('./owner-reference-audit.cjs');
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function auditCurrentOwnerLock({pin,ownerText,lock,finalDocument,artifacts}={}){
 const pinErrors=validatePin(pin);
 if(pinErrors.length)return {ok:false,errors:pinErrors,revision:null,finalTarneebVerified:false,finalTarneebBlobSha:null,verifiedFinalCopies:0,readOnly:true};
 const errors=[],x=pin.expected,f=x.finalTarneeb;
 if(typeof ownerText!=='string'||gitBlobSha(ownerText)!==pin.sourceBlobSha)errors.push('Untrusted owner register Git blob');
 function verify(entry,sha,label){
  if(!entry||entry.sha!==sha||typeof entry.text!=='string'||gitBlobSha(entry.text)!==sha)
   errors.push('Untrusted '+label+' Git blob');
 }
 verify(lock,x.latestApprovalLock.blobSha,'revision 5 lock');
 verify(finalDocument,f.document.blobSha,'December 11 final lock');
 let doc,l;
 try{doc=JSON.parse(ownerText);l=JSON.parse(lock.text);}catch{errors.push('Invalid owner register or lock JSON');}
 if(!object(doc)||!object(l))errors.push('Owner register and lock must be objects');
 if(object(doc)&&object(l)){
  if(l.schema!=='fattet-l3bet.owner-approval-lock'||l.revision!==5||l.count!==6||
   l.authority?.type!=='explicit-owner-decision-append-only'||l.authority?.ownerDecisionDate!=='2026-12-09'||
   l.authority?.ownerQuote!=='اعتمد بالكامل'||!eq(l.authority?.changedFields,[
    'tarneeb:ownerApproval:decisionDate','tarneeb:frozenDecisions:G01-07','tarneeb:frozenDecisions:G01-08',
    'baselines:approvedTarneeb20261209','tarneeb:traceability:approvedVisualBaseline20261209']))errors.push('Revision 5 owner decision mismatch');
  if(!eq(l.sharedDecisions,doc.sharedDecisions))errors.push('Shared decisions differ from revision 5 lock');
  const approved=(Array.isArray(doc.games)?doc.games.filter(g=>g?.ownerApproval?.locked):[]).map(({number,id,ownerApproval,frozenDecisions,inheritedSharedDecisions})=>
   ({number,id,ownerApproval,frozenDecisions,inheritedSharedDecisions}));
  if(!eq(approved,l.approvedGames)||approved?.length!==6||doc.counts?.networkApproved!==0)
   errors.push('Register and lock approval records differ');
  const historical=doc.baselines?.approvedTarneeb20261209;
  if(historical?.blobSha!==l.authority?.approvedHtmlBlobSha||
   historical?.sourceCommit!==l.authority?.sourceCommit||historical?.ownerLocked!==true)
   errors.push('Historical Tarneeb reference mismatch');
 }
 if(typeof finalDocument?.text!=='string'||!finalDocument.text.includes('اعتمدها اعتماد كامل الطرنيب لجميع النسخ واغلقها')||
  !finalDocument.text.includes(f.scope)||!finalDocument.text.includes(f.blobSha))
  errors.push('December 11 explicit final decision or artifact binding missing');
 if(!Array.isArray(artifacts)||artifacts.length!==f.artifacts.length)errors.push('Missing final artifact copies');
 else for(let i=0;i<f.artifacts.length;i++){
  const a=artifacts[i],target=f.artifacts[i];
  if(a?.branch!==target.branch||a?.path!==target.path)errors.push('Final artifact path mismatch: '+target.path);
  verify(a,f.blobSha,target.branch+':'+target.path);
 }
 return {ok:errors.length===0,errors,revision:5,finalTarneebVerified:errors.length===0,
  finalTarneebBlobSha:errors.length===0?f.blobSha:null,verifiedFinalCopies:errors.length===0?3:0,readOnly:true};
}
module.exports={auditCurrentOwnerLock};
