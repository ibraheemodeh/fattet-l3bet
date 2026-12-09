'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {loadPin,gitBlobSha,validatePin,auditOwnerReference}=require('../core/owner-reference-audit.cjs');
const {run,URL}=require('../bin/owner-reference-audit.cjs');
const clone=o=>JSON.parse(JSON.stringify(o));
function fixture(){
 const doc={schema:'fattet-l3bet.owner-game-approvals',canonicalRepo:'ibraheemodeh/fattet-l3bet',
  referenceBranch:'owner/approved-game-reference-20261208',
  governance:{technicalEvidenceNotOwnerApproval:true},
  counts:{total:50,approvedByOwnerOffline:6,awaitingOwner:44,networkApproved:0},
  sharedDecisions:['SH-06','SH-07','SH-08','SH-09','SH-10','SH-11'].map(id=>({
   id,text:loadPin().expected.ownerSharedDecisionTexts[id]||'Frozen owner decision '+id+'; UI cannot change without explicit owner signoff.'
  })),
  games:Array.from({length:50},(_,i)=>({number:i+1,ownerApproval:{
   status:i<6?'APPROVED_OFFLINE_WEB':i===6?'IN_PROGRESS_OWNER_UAT':'NOT_YET_OWNER_APPROVED',
   locked:i<6,scope:i<6?'WEB_OFFLINE_WITH_BOTS_ONLY':null
  }}))
 };
 const content=JSON.stringify(doc),pin=clone(loadPin());
 pin.sourceBlobSha=gitBlobSha(content);
 return {doc,content,pin};
}
test('pin is valid and keeps authority on owner reference branch',()=>{
 const p=loadPin();
 assert.deepEqual(validatePin(p),[]);
 assert.equal(p.expected.nextUnapprovedGame,7);
 assert.deepEqual(p.expected.approvedOfflineGames,[1,2,3,4,5,6]);
 assert.equal(p.safeguards.neverEditMain,true);
 assert.equal(p.expected.latestApprovalLock.revision,4);
 assert.ok(p.expected.ownerSharedDecisionTexts['SH-10'].includes('30 ثانية'));
 assert.ok(p.expected.ownerSharedDecisionTexts['SH-06'].includes('أعلى يمين الطاولة'));
});
test('only the matching Git blob and six explicit owner decisions pass',()=>{
 const {content,pin}=fixture();
 const report=auditOwnerReference({pin,content,reportedSha:pin.sourceBlobSha});
 assert.equal(report.ok,true);assert.equal(report.nextGame,7);
 assert.equal(report.networkApproved,0);assert.equal(report.readOnly,true);
});
test('stale pin, forged reported SHA and changed owner reference fail closed',()=>{
 const {doc,content,pin}=fixture();
 assert.equal(auditOwnerReference({pin,content,reportedSha:'a'.repeat(40)}).ok,false);
 assert.equal(auditOwnerReference({pin:{...pin,sourceBlobSha:'b'.repeat(40)},
  content,reportedSha:pin.sourceBlobSha}).ok,false);
 doc.games[6].ownerApproval={status:'APPROVED_OFFLINE_WEB',locked:true,scope:'WEB_OFFLINE_WITH_BOTS_ONLY'};
 const altered=JSON.stringify(doc);
 const changed=clone(pin);changed.sourceBlobSha=gitBlobSha(altered);
 const r=auditOwnerReference({pin:changed,content:altered,reportedSha:changed.sourceBlobSha});
 assert.equal(r.ok,false);
 assert.ok(r.errors.some(e=>/Human approvals/.test(e)));
});
test('missing owner decisions or misleading legacy counts cannot pass',()=>{
 const {doc,pin}=fixture();
 doc.sharedDecisions=doc.sharedDecisions.filter(x=>x.id!=='SH-10');
 doc.counts.approvedByOwnerOffline=50;
 const content=JSON.stringify(doc);
 pin.sourceBlobSha=gitBlobSha(content);
 const report=auditOwnerReference({pin,content,reportedSha:pin.sourceBlobSha});
 assert.equal(report.ok,false);
 assert.ok(report.errors.some(e=>e.includes('SH-10')));
 assert.ok(report.errors.some(e=>e.includes('counts')));
});
test('live read-only fetch is allowlisted and never mutates GitHub',async()=>{
 const {content,pin}=fixture();
 const original=loadPin;
 // Live run uses the checked-in production pin. Supply an identical raw blob
 // would only pass if it exactly matched that pin; here we verify fail-closed.
 let call;
 const fake=async(url,options)=>{
  call={url,options};
  return {ok:true,json:async()=>({encoding:'base64',
   sha:pin.sourceBlobSha,content:Buffer.from(content).toString('base64')})};
 };
 const report=await run({fetchImpl:fake,token:''});
 assert.equal(report.ok,false);
 assert.equal(call.url,URL);assert.equal(call.options.method,'GET');
 assert.equal(call.options.headers.Authorization,undefined);
 assert.equal(report.nextGame,null);
 assert.equal(original,loadPin);
});
test('a 20-second regression cannot pass even with matching source blob hashes',()=>{
 const {doc,pin}=fixture();
 doc.sharedDecisions.find(x=>x.id==='SH-10').text='The timer is 20 seconds again for only one game and all other games remain excluded from this owner decision.';
 const content=JSON.stringify(doc);pin.sourceBlobSha=gitBlobSha(content);
 const result=auditOwnerReference({pin,content,reportedSha:pin.sourceBlobSha});
 assert.equal(result.ok,false);
 assert.ok(result.errors.some(e=>e.includes('SH-10')));
});
test('network failures do not silently approve an unverified game',async()=>{
 await assert.rejects(run({fetchImpl:async()=>({ok:false,status:404}),token:''}),/not accessible/);
});
