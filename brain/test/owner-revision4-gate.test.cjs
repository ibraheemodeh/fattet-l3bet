'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {gitBlobSha,loadPin}=require('../core/owner-reference-audit.cjs');
const {auditRevision4}=require('../core/owner-revision4-gate.cjs');
const {run,URLS}=require('../bin/owner-revision4-gate.cjs');
const copy=x=>JSON.parse(JSON.stringify(x));
function fixture(){
 const pin=copy(loadPin()),t=pin.expected.ownerSharedDecisionTexts;
 pin.expected.latestApprovalLock=pin.expected.historicalRevision4.lock;
 const shared=['SH-06','SH-07','SH-10'].map(id=>({id,scope:'UI',text:t[id]}));
 const approvedGames=[1,2,3,4,5,6].map(i=>({number:i,id:'game'+i,
  ownerApproval:{status:'APPROVED_OFFLINE_WEB',locked:true},
  frozenDecisions:[{id:'G0'+i+'-01',statement:'Locked'}],inheritedSharedDecisions:['SH-10']}));
 const owner={sharedDecisions:shared,counts:{networkApproved:0},games:[
  ...approvedGames,{number:7,ownerApproval:{status:'IN_PROGRESS_OWNER_UAT',locked:false}}
 ]};
 const lock={schema:'fattet-l3bet.owner-approval-lock',revision:4,count:6,
  authority:{type:'explicit-owner-decision-append-only',ownerDecisionDate:'2026-12-09',
   ownerQuote:'اعتمد جدول النتائج الموجود في تركس كملكس في جميع الالعاب واعرضها على اليسار فوق . واعتمد اخر لمه في جميع العاب الورق واعرضها على اليمين فوق',
   changedFields:['sharedDecisions:SH-06','sharedDecisions:SH-07']},
  sharedDecisions:shared,approvedGames};
 const ownerText=JSON.stringify(owner),lockText=JSON.stringify(lock);
 pin.sourceBlobSha=gitBlobSha(ownerText);
 pin.expected.latestApprovalLock.blobSha=gitBlobSha(lockText);
 return {pin,owner,lock,ownerText,lockText,ownerReportedSha:pin.sourceBlobSha,
  lockReportedSha:pin.expected.latestApprovalLock.blobSha};
}
test('exact owner revision4 validates 30-second decision without inventing release approval',()=>{
 const r=auditRevision4(fixture());
 assert.equal(r.ok,true);assert.equal(r.ownerApprovedOfflineGames,6);
 assert.equal(r.all50GamesApproved,false);assert.equal(r.readOnly,true);
});
test('forged owner wording fails even when source SHA was updated by an attacker',()=>{
 const v=fixture();v.lock.authority.ownerQuote='غير المؤقت للعبة الخامسة فقط';
 v.lockText=JSON.stringify(v.lock);v.lockReportedSha=gitBlobSha(v.lockText);
 v.pin.expected.latestApprovalLock.blobSha=v.lockReportedSha;
 assert.equal(auditRevision4(v).ok,false);
});
test('old last-trick LEFT shared decision cannot be silently accepted',()=>{
 const v=fixture();v.owner.sharedDecisions.find(x=>x.id==='SH-06').text='آخر لمّة على اليسار تحت النتائج';
 v.ownerText=JSON.stringify(v.owner);v.ownerReportedSha=gitBlobSha(v.ownerText);
 v.pin.sourceBlobSha=v.ownerReportedSha;
 assert.ok(auditRevision4(v).errors.some(x=>x.includes('SH-06')));
});
test('unapproved game cannot be elevated to owner-locked in revision 4',()=>{
 const v=fixture();v.owner.games[6].ownerApproval.locked=true;
 v.ownerText=JSON.stringify(v.owner);v.ownerReportedSha=gitBlobSha(v.ownerText);
 v.pin.sourceBlobSha=v.ownerReportedSha;
 assert.equal(auditRevision4(v).ok,false);
});
test('reader uses two GET-only GitHub paths and rejects absent source',async()=>{
 const v=fixture(),calls=[];
 const responses=[{content:Buffer.from(v.ownerText).toString('base64'),encoding:'base64',sha:v.ownerReportedSha},
  {content:Buffer.from(v.lockText).toString('base64'),encoding:'base64',sha:v.lockReportedSha}];
 const audit=await run({fetchImpl:async(url,opt)=>{
  calls.push({url,opt});return {ok:true,json:async()=>responses[calls.length-1]};
 }});
 assert.equal(audit.ok,false,'test fixture must not equal real owner source SHA');
 assert.deepEqual(calls.map(x=>x.url),URLS);
 assert.ok(calls.every(x=>x.opt.method==='GET'));
 await assert.rejects(run({fetchImpl:async()=>({ok:false})}),/failed closed/);
});
