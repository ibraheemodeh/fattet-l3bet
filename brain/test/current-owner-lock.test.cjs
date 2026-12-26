'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {loadPin,gitBlobSha,validatePin}=require('../core/owner-reference-audit.cjs');
const {auditCurrentOwnerLock}=require('../core/current-owner-lock.cjs');
const {reader,API}=require('../bin/owner-github-reader.cjs');
function entry(text){return {text,sha:gitBlobSha(text)};}
function fixture(){
 const pin=loadPin(),f=pin.expected.finalTarneeb;
 const html=entry('<html>approved final fixture</html>');f.blobSha=html.sha;pin.expected.approvedWebBaselineBlobSha=html.sha;
 const historical={blobSha:'a'.repeat(40),sourceCommit:'b'.repeat(40),ownerLocked:true};
 const games=Array.from({length:6},(_,i)=>({number:i+1,id:'g'+(i+1),ownerApproval:{locked:true},frozenDecisions:[],inheritedSharedDecisions:[]}));
 const shared=[{id:'SH-10',text:'30s'}];
 const owner={games,sharedDecisions:shared,counts:{networkApproved:0},baselines:{approvedTarneeb20261209:historical}};
 pin.sourceBlobSha=gitBlobSha(JSON.stringify(owner));
 const lock={schema:'fattet-l3bet.owner-approval-lock',revision:5,count:6,authority:{type:'explicit-owner-decision-append-only',ownerDecisionDate:'2026-12-09',ownerQuote:'اعتمد بالكامل',changedFields:['tarneeb:ownerApproval:decisionDate','tarneeb:frozenDecisions:G01-07','tarneeb:frozenDecisions:G01-08','baselines:approvedTarneeb20261209','tarneeb:traceability:approvedVisualBaseline20261209'],approvedHtmlBlobSha:historical.blobSha,sourceCommit:historical.sourceCommit},sharedDecisions:shared,approvedGames:games};
 const locked=entry(JSON.stringify(lock));pin.expected.latestApprovalLock.blobSha=locked.sha;
 const finalDocument=entry('اعتمدها اعتماد كامل الطرنيب لجميع النسخ واغلقها '+f.scope+' '+f.blobSha);
 f.document.blobSha=finalDocument.sha;
 return {pin,ownerText:JSON.stringify(owner),lock:locked,finalDocument,artifacts:f.artifacts.map(t=>({...t,...html}))};
}
test('revision5 register and three final copies are independently checked',()=>{
 const r=auditCurrentOwnerLock(fixture());
 assert.equal(r.ok,true);assert.equal(r.finalTarneebVerified,true);assert.equal(r.verifiedFinalCopies,3);
});
test('changed final artifact, absent copy, swapped branch or changed lock all block',()=>{
 for(const tamper of [
  v=>v.artifacts[0].text+='!',
  v=>v.artifacts.pop(),
  v=>v.artifacts[1].branch='main',
  v=>v.finalDocument.text+='!',
  v=>v.lock.text+='!',
  v=>{const d=JSON.parse(v.ownerText);d.games[0].frozenDecisions.push('unapproved');v.ownerText=JSON.stringify(d)},
  v=>{const d=JSON.parse(v.ownerText);d.counts.networkApproved=1;v.ownerText=JSON.stringify(d)}
 ]){
  const v=fixture();tamper(v);const r=auditCurrentOwnerLock(v);assert.equal(r.ok,false);assert.equal(r.finalTarneebVerified,false);
 }
});
test('malformed final source paths or mismatched baseline pin fail closed',()=>{
 for(const mutate of [p=>p.expected.finalTarneeb.artifacts[1].path='preview/old.html',p=>p.expected.finalTarneeb.blobSha='a'.repeat(40),p=>p.expected.latestApprovalLock.revision=4]){
  const p=loadPin();mutate(p);assert.notEqual(validatePin(p).length,0);
 }
});
test('large-file metadata is tied to branch before blob read, bytes verified, cached by SHA',async()=>{
 const data=entry('fixture large file bytes'),calls=[];
 const get=reader(async(url,opts)=>{
  calls.push({url,opts});
  return {ok:true,json:async()=>url.includes('/git/blobs/')?{sha:data.sha,encoding:'base64',content:Buffer.from(data.text).toString('base64')}:{sha:data.sha,encoding:'none',content:''}};
 },'','test');
 const a=await get.file('main','releases/final.html',data.sha);
 const b=await get.file('gh-pages','index.html',data.sha);
 assert.equal(a.text,b.text);assert.equal(calls.length,3);
 assert.equal(calls.filter(x=>x.url===API+'/git/blobs/'+data.sha).length,1);
 assert.ok(calls.every(x=>x.opts.method==='GET'));
 await assert.rejects(get.file('gh-pages','index.html','f'.repeat(40)),/changed since pin/);
});
test('large-file pointer with invalid content fails even when GitHub reports pinned SHA',async()=>{
 const data=entry('valid'),r=reader(async(url)=>({ok:true,json:async()=>url.includes('/git/blobs/')?
  {sha:data.sha,encoding:'base64',content:Buffer.from('tampered').toString('base64')}:{sha:data.sha,encoding:'none',content:''}}),'','test');
 await assert.rejects(r.file('gh-pages','index.html',data.sha),/integrity check failed/);
});
