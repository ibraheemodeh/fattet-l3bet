'use strict';
// Model protocol prototype: offline fixture ONLY. No HTTP client, keys, paid service,
// shell, GitHub writer or autonomous agent is installed.
const {decodeCandidate}=require('./model-candidate.cjs');
const {evaluate}=require('./sandbox-evaluate.cjs');
const SHA=/^[a-f0-9]{40}$/;
async function runFixture({root,sourceSha,provider,evaluator=evaluate}={}){
 if(!SHA.test(sourceSha||''))throw Error('A full 40-character source SHA is required');
 if(!provider||provider.kind!=='fixture'||typeof provider.generate!=='function')
  throw Error('Offline fixture provider only; external LLM services are disabled');
 if(typeof root!=='string'||root.length<1)throw Error('A disposable workspace root is required');
 const prompt=Object.freeze({
  modelInputKind:'test-fixture',repository:'ibraheemodeh/fattet-l3bet',
  branch:'brain/independent-lab',baseSha:sourceSha,
  instruction:'Produce ONLY a structured candidate JSON for a disposable offline experiment. No releases, merges or GitHub writes.'
 });
 const raw=await provider.generate(prompt);
 const candidate=decodeCandidate(raw,sourceSha);
 const evaluation=await evaluator({root,candidate,sourceSha});
 if(!evaluation||!['PASS','FAIL'].includes(evaluation.status))
  throw Error('Invalid sandbox test result');
 return {
  schemaVersion:1,mode:'mock-model-experiment',
  modelConnected:false,sourceSha,result:evaluation.status,
  changedPaths:evaluation.changedPaths,
  tests:evaluation.testedFiles||null,
  codePushed:false,prCreated:false,approvedForMerge:false,
  note:'Only a mock provider generated a disposable candidate. External AI, paid API calls, PRs, merges and releases remain disabled. A PASS is not owner acceptance.'
 };
}
module.exports={runFixture};
