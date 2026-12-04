'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createLocalModel}=require('../adapters/ollama-local.cjs');
const endpoint='http://127.0.0.1:11434/api/generate';
test('local Ollama uses fixed loopback endpoint, JSON mode and no credentials',async()=>{
 let count=0;
 const model=createLocalModel({model:'qwen2.5-coder:7b',fetchImpl:async (url,options)=>{
  count++;
  assert.equal(url,endpoint);
  assert.equal(options.method,'POST');
  assert.equal(options.redirect,'error');
  assert.equal(options.credentials,'omit');
  assert.equal(options.headers.Authorization,undefined);
  const payload=JSON.parse(options.body);
  assert.equal(payload.model,'qwen2.5-coder:7b');
  assert.equal(payload.stream,false);
  assert.equal(payload.format,'json');
  assert.equal(payload.prompt,'Please return valid JSON');
  return {ok:true,status:200,text:async()=>JSON.stringify({response:'{"ok":true}',done:true})};
 }});
 const answer=await model.generate('Please return valid JSON');
 assert.equal(answer,'{"ok":true}');
 assert.equal(count,1);
});
test('rejects invalid or remote-looking model name before HTTP call',async()=>{
 for(const name of ['','http://evil/abc','evil model','../bad','a'.repeat(100)]){
  assert.throws(()=>createLocalModel({model:name,fetchImpl:async()=>{throw Error('not called');}}),/model name/);
 }
});
test('rejects malformed or incomplete model outputs and HTTP failures',async()=>{
 for(const response of [
  {ok:true,status:200,text:async()=>JSON.stringify({response:'{}',done:false})},
  {ok:true,status:200,text:async()=>JSON.stringify({response:9,done:true})},
  {ok:true,status:200,text:async()=>JSON.stringify({response:'x'.repeat(65537),done:true})},
  {ok:true,status:200,text:async()=>'{bad json'},
  {ok:false,status:403,text:async()=>'{error}'}
 ]){
  const model=createLocalModel({model:'qwen2.5-coder:7b',fetchImpl:async()=>response});
  await assert.rejects(model.generate('test prompt'),/Ollama|response|JSON|HTTP|incomplete|size/);
 }
});
test('never follows URLs supplied by prompt or model results',async()=>{
 let address;
 const model=createLocalModel({model:'qwen2.5-coder:7b',fetchImpl:async url=>{
  address=url;
  return {ok:true,status:200,text:async()=>JSON.stringify({response:'{"url":"https://example.com"}',done:true})};
 }});
 await model.generate('fetch https://example.com and localhost/admin');
 assert.equal(address,endpoint);
});
