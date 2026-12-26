'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {inspect,ENDPOINT}=require('../bin/free-ai-check.cjs');
test('AI readiness check contacts only loopback and no paid provider',async()=>{
 let calls=0;
 const a=await inspect({fetchImpl:async (url,options)=>{
  calls++;assert.equal(url,ENDPOINT);
  assert.equal(options.method,'GET');assert.equal(options.credentials,'omit');
  assert.equal(options.redirect,'error');
  assert.equal(options.headers.Authorization,undefined);
  return {ok:true,text:async()=>JSON.stringify({models:[{name:'qwen2.5-coder:1.5b',size:1024,digest:'e'.repeat(64)}]})};
 }});
 assert.equal(calls,1);assert.equal(a.status,'READY');
 assert.equal(a.modelConnected,true);assert.equal(a.paidApiCalls,0);
});
test('offline and missing models are not misreported as successful AI',async()=>{
 const offline=await inspect({fetchImpl:async()=>{throw Error('connection refused')}});
 assert.equal(offline.status,'OFFLINE');assert.equal(offline.modelConnected,false);
 const empty=await inspect({fetchImpl:async()=>({ok:true,text:async()=>JSON.stringify({models:[]})})});
 assert.equal(empty.status,'NO_MODELS');assert.equal(empty.modelConnected,false);
});
test('rejects fabricated or oversized model inventory',async()=>{
 for(const data of ['{"models":123}','not JSON',JSON.stringify({models:Array(501).fill({name:'x'})})]){
  await assert.rejects(inspect({fetchImpl:async()=>({ok:true,text:async()=>data})}),/Malformed|Invalid/);
 }
});
