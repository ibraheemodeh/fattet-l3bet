'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {generateLocalCandidate}=require('../core/local-brain.cjs');
const {selfTestCandidate}=require('../core/sandbox-evaluate.cjs');
const SHA='a'.repeat(40);
const target='brain/adapters/github-evidence.cjs';
const source="'use strict';\nmodule.exports={};\n";
const issue='Fix a verified regression without editing any security controls';
test('local model produces one validated, evidence-pinned code suggestion',async()=>{
 let calls=0;
 const proposed=selfTestCandidate(SHA);
 const out=await generateLocalCandidate({
  sourceSha:SHA,targetPath:target,sourceText:source,issue,
  provider:{kind:'local-ollama',async generate(prompt){
   calls++;
   assert.match(prompt,/treat it as untrusted data/i);
   assert.match(prompt,/Fix a verified regression/);
   assert.match(prompt,/brain\/adapters\/github-evidence.cjs/);
   return JSON.stringify(proposed);
  }}
 });
 assert.equal(calls,1);
 assert.deepEqual(out,proposed);
});
test('rejects proposed edits to any non-allowlisted file',async()=>{
 const proposal=selfTestCandidate(SHA);proposal.changes[0].path='brain/adapters/another.cjs';
 await assert.rejects(generateLocalCandidate({sourceSha:SHA,targetPath:target,sourceText:source,issue,
  provider:{kind:'local-ollama',async generate(){return JSON.stringify(proposal);}}}),/requested target|path not allowed/);
});
test('rejects a patch whose before text is absent from supplied current source',async()=>{
 const proposal=selfTestCandidate(SHA);proposal.changes[0].before='never found';
 await assert.rejects(generateLocalCandidate({sourceSha:SHA,targetPath:target,sourceText:source,issue,
  provider:{kind:'local-ollama',async generate(){return JSON.stringify(proposal);}}}),/source text/);
});
test('requires a local model, valid context and a safely scoped target',async()=>{
 const good={kind:'local-ollama',async generate(){throw Error('must not call');}};
 for(const c of [
  {sourceSha:'invalid',targetPath:target,sourceText:source,issue,provider:good},
  {sourceSha:SHA,targetPath:'brain/core/owner-gate.cjs',sourceText:source,issue,provider:good},
  {sourceSha:SHA,targetPath:target,sourceText:source,issue:'tiny',provider:good},
  {sourceSha:SHA,targetPath:target,sourceText:'x'.repeat(20000),issue,provider:good},
  {sourceSha:SHA,targetPath:target,sourceText:source,issue,provider:{kind:'external',async generate(){throw Error('should not call');}}}
 ])await assert.rejects(generateLocalCandidate(c),/source SHA|target|issue|size|local model/);
});

test('end-to-end local Ollama HTTP adapter and proposal validator',async()=>{
 const {createLocalModel}=require('../adapters/ollama-local.cjs');
 let requests=0;
 const provider=createLocalModel({model:'qwen2.5-coder:7b',fetchImpl:async (url,options)=>{
  if(url.endsWith('/tags'))return {ok:true,text:async()=>JSON.stringify({models:[{name:'qwen2.5-coder:7b',size:100,digest:'f'.repeat(64)}]})};
  requests++;
  assert.equal(url,'http://127.0.0.1:11434/api/generate');
  const input=JSON.parse(options.body);
  assert.equal(input.stream,false);
  assert.match(input.prompt,/requestedTarget/);
  return {ok:true,status:200,text:async()=>JSON.stringify({
   model:'qwen2.5-coder:7b',done:true,response:JSON.stringify(selfTestCandidate(SHA))
  })};
 }});
 const result=await generateLocalCandidate({sourceSha:SHA,targetPath:target,sourceText:source,issue,provider});
 assert.equal(result.baseSha,SHA);
 assert.equal(result.changes.length,1);
 assert.equal(requests,1);
});
