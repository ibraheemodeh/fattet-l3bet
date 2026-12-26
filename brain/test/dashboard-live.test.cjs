'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createHandler}=require('../bin/serve-dashboard.cjs');
const {WATCHED}=require('../core/audit-snapshot.cjs');
function fake(url,method='GET',host='127.0.0.1:8765'){
 const result={status:null,headers:{},payload:null};
 const req={url,method,headers:{host}};
 const res={
  setHeader(k,v){result.headers[k]=v},
  writeHead(code,heads){result.status=code;Object.assign(result.headers,heads)},
  end(body){result.payload=body}
 };
 return {req,res,result};
}
test('integrated dashboard serves a real overview from verified local memory',async()=>{
 const f=fake('/api/overview'),handler=createHandler();
 await handler(f.req,f.res);
 assert.equal(f.result.status,200);
 const r=JSON.parse(f.result.payload);
 assert.equal(r.schemaVersion,1);
 assert.equal(r.summary.total,10);
 assert.equal(r.summary.zeroPaidApiBudgetUsd,0);
 assert.equal(r.githubWrites,false);
 assert.equal(f.result.headers['Cache-Control'],'no-store');
});
test('model status is read-only and explicitly distinguishes disconnected AI',async()=>{
 const f=fake('/api/model');
 let probes=0;
 const handler=createHandler(undefined,{
  probe:async()=>{probes++;return {status:'OFFLINE',modelConnected:false,paidApiCalls:0}}
 });
 await handler(f.req,f.res);
 assert.equal(probes,1);
 assert.equal(f.result.status,200);
 assert.equal(JSON.parse(f.result.payload).modelConnected,false);
});
test('GitHub CI is verified only when manually requested and exposes no secrets',async()=>{
 let audits=0;
 const handler=createHandler(undefined,{audit:async()=>{
  audits++;
  return {readOnly:true,repository:'ibraheemodeh/fattet-l3bet',
   accepted:false,checkedAt:'2026-12-04T00:00:00.000Z',
   branches:WATCHED.map((w,i)=>({branch:w.branch,headSha:'a'.repeat(40),evidence:[{name:w.workflows[0],state:'PENDING',headSha:'a'.repeat(40),runId:i+1,conclusion:null}]})),
   token:'SHOULD_NOT_LEAK'};
 }});
 const start=fake('/');
 handler(start.req,start.res);
 assert.equal(start.result.status,200);
 assert.equal(audits,0);
 const f=fake('/api/github');
 await handler(f.req,f.res);
 const parsed=JSON.parse(f.result.payload);
 assert.equal(audits,1);
 assert.equal(parsed.status,'REVIEW_REQUIRED');
 assert.equal(parsed.token,undefined);
 assert.ok(parsed.branches[0].evidence[0].state==='PENDING');
});
test('integrated dashboard denies cross-host API requests and all writes',async()=>{
 let touched=false;
 const handler=createHandler(undefined,{probe:async()=>{touched=true}});
 const foreign=fake('/api/model','GET','attacker.example:8765');
 await handler(foreign.req,foreign.res);
 assert.equal(foreign.result.status,403);
 const post=fake('/api/model','POST');
 await handler(post.req,post.res);
 assert.equal(post.result.status,405);
 const write=fake('/api/change-status','POST');
 handler(write.req,write.res);
 assert.equal(write.result.status,405);
 assert.equal(touched,false);
});
test('dashboard contains real model and GitHub refresh controls',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const html=fs.readFileSync(path.join(__dirname,'../dashboard/index.html'),'utf8');
 for(const text of ['/api/overview','/api/model','/api/github','refresh-runtime','check-github'])
  assert.ok(html.includes(text),text);
});

test('dashboard inline JavaScript is syntactically valid and rendered page contains no injected closing HTML in script',()=>{
 const {Script}=require('node:vm'),fs=require('node:fs'),path=require('node:path');
 const html=fs.readFileSync(path.join(__dirname,'../dashboard/index.html'),'utf8');
 const opening='<script>',closing='</script>';
 assert.equal(html.split(opening).length-1,1);
 assert.equal(html.split(closing).length-1,1);
 const start=html.indexOf(opening)+opening.length,end=html.lastIndexOf(closing);
 const code=html.slice(start,end);
 assert.doesNotMatch(code,/<\/body>|<\/html>/);
 assert.doesNotThrow(()=>new Script(code,{filename:'brain/dashboard/index.html'}));
});
test('DNS-rebound foreign host cannot read dashboard memory files',async()=>{
 const handler=createHandler();
 for(const route of ['/','/memory/lessons.json','/memory/task-board.json']){
  const f=fake(route,'GET','attacker.example:8765');await handler(f.req,f.res);assert.equal(f.result.status,403);
 }
});
