'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {apiResponse}=require('../bin/dashboard-api.cjs');
function make(url,method='GET',host='127.0.0.1:8765'){
 const headers={},out={code:0,body:null,headers};
 return {req:{url,method,headers:{host}},res:{
  setHeader:(k,v)=>{headers[k]=v},
  writeHead:(s,h)=>{out.code=s;Object.assign(headers,h)},
  end:(x)=>{out.body=JSON.parse(x)}
 },out};
}
const repo='ibraheemodeh/fattet-l3bet';
const {WATCHED}=require('../core/audit-snapshot.cjs');
const {loadPin}=require('../core/owner-reference-audit.cjs');
const {REQUIRED_WORKFLOWS}=require('../core/game-evidence-audit.cjs');
test('serves verified local overview from registry without calls to paid providers',async()=>{
 const a=make('/api/overview');
 const result=await apiResponse(a.req,a.res);
 assert.equal(result,true);assert.equal(a.out.code,200);
 assert.equal(a.out.body.summary.total,10);
 assert.equal(a.out.body.summary.zeroPaidApiBudgetUsd,0);
 assert.equal(a.out.body.modelConnected,false);
 assert.equal(a.out.headers['Cache-Control'],'no-store');
 assert.equal(a.out.headers['Access-Control-Allow-Origin'],undefined);
});
test('probes only caller-provided local model status with no paid access',async()=>{
 const a=make('/api/model');
 let called=0;
 await apiResponse(a.req,a.res,{probe:async()=>{called++;return {status:'OFFLINE',modelConnected:false,paidApiCalls:0}}});
 assert.equal(called,1);assert.equal(a.out.code,200);
 assert.equal(a.out.body.status,'OFFLINE');
 assert.equal(a.out.body.paidApiCalls,0);
});
test('scoped GitHub view redacts all raw data and cannot claim owner acceptance',async()=>{
 const a=make('/api/github');
 let count=0;
 await apiResponse(a.req,a.res,{audit:async({token})=>{
  count++;assert.equal(token,'');
  return {repository:repo,readOnly:true,accepted:true,checkedAt:'2026-12-04T00:00:00Z',
   branches:WATCHED.map((w,i)=>({branch:w.branch,headSha:'a'.repeat(40),evidence:[{name:w.workflows[0],state:'PASS',headSha:'a'.repeat(40),runId:i+1,conclusion:'success'}]})),
   secret:'SHOULD_NOT_LEAK'};
 }});
 assert.equal(count,1);assert.equal(a.out.code,200);
 assert.equal(a.out.body.status,'REQUIRED_CI_PASS');
 assert.equal(a.out.body.secret,undefined);
 assert.match(a.out.body.notice,/Not approval/);
});
test('rejects foreign hostnames and POST before calling any providers',async()=>{
 let invoked=false;
 const deps={probe:async()=>{invoked=true}};
 for(const a of [make('/api/model','POST'),make('/api/model','GET','evil.example:8765')]){
  assert.equal(await apiResponse(a.req,a.res,deps),true);
  assert.ok([403,405].includes(a.out.code));
 }
 assert.equal(invoked,false);
});
test('missing or untrusted live evidence fails closed with no exception leakage',async()=>{
 const a=make('/api/github');
 await apiResponse(a.req,a.res,{audit:async()=>{throw Error('PRIVATE_TOKEN')}}); 
 assert.equal(a.out.code,503);
 assert.doesNotMatch(JSON.stringify(a.out.body),/PRIVATE_TOKEN/);
 const b=make('/api/github');
 await apiResponse(b.req,b.res,{audit:async()=>({repository:'evil',readOnly:false})});
 assert.equal(b.out.code,503);
 const c=make('/api/model');
 await apiResponse(c.req,c.res,{probe:async()=>({modelConnected:true,paidApiCalls:12})});
 assert.equal(c.out.code,503);
});
test('API rejects non-enumerated paths',async()=>{
 const a=make('/api/change-task');
 assert.equal(await apiResponse(a.req,a.res),false);
 assert.equal(a.out.code,0);
});

test('manual owner UAT endpoint verifies both sources, hides secrets, and cannot approve games',async()=>{
 const a=make('/api/owner-uat');
 let o=0,g=0;
 await apiResponse(a.req,a.res,{
  ownerGate:async()=>{o++;return {ok:true,readOnly:true,revision:5,finalTarneebVerified:true,verifiedFinalCopies:3,observedBlobSha:loadPin().sourceBlobSha,finalTarneebBlobSha:loadPin().expected.finalTarneeb.blobSha,errors:[],secret:'DO_NOT_SHOW'}},
  gameGate:async()=>{g++;return {ok:true,readOnly:true,historical:true,sourceSha:loadPin().expected.reviewCandidate.sourceSha,
   requiredPassed:1,requiredTotal:1,requiredRuns:[{name:REQUIRED_WORKFLOWS[0],passed:true,runId:42,headSha:loadPin().expected.reviewCandidate.sourceSha}],
   desktopReleaseBlocked:true,otherFailedRuns:[{name:'Test and build desktop',runId:43}],
   errors:[],secret:'HIDDEN'}}
 });
 assert.equal(a.out.code,200);assert.equal(o,1);assert.equal(g,1);
 assert.equal(a.out.body.status,'REFERENCE_VERIFIED_HISTORICAL_EVIDENCE_PASS');
 assert.equal(a.out.body.ownerTurnSeconds,30);
 assert.equal(a.out.body.ownerApproved,false);
 assert.equal(a.out.body.releaseApproved,false);
 assert.equal(a.out.body.desktopReleaseBlocked,true);
 assert.equal(a.out.body.secret,undefined);
 assert.doesNotMatch(JSON.stringify(a.out.body),/DO_NOT_SHOW|HIDDEN/);
});
test('owner UAT audit is opt-in, rejects POST and blocks untrusted evidence',async()=>{
 let calls=0;
 const deps={ownerGate:async()=>{calls++;return {ok:true,readOnly:true}},
  gameGate:async()=>{calls++;return {ok:false,readOnly:false}}};
 const a=make('/api/overview');
 await apiResponse(a.req,a.res,deps);
 assert.equal(calls,0);
 const post=make('/api/owner-uat','POST');
 await apiResponse(post.req,post.res,deps);
 assert.equal(post.out.code,405);assert.equal(calls,0);
 const bad=make('/api/owner-uat');
 await apiResponse(bad.req,bad.res,deps);
 assert.equal(bad.out.code,503);
 assert.equal(bad.out.body.verified,false);
});
