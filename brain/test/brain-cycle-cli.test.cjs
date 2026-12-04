'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {parseArgs}=require('../bin/brain-cycle.cjs');
const issue='Verify test-only patch is checked by an isolated Docker runner';
const target='brain/adapters/github-evidence.cjs';
test('fixture cycle has required owner task, target and absolute report destination',()=>{
 const obj=parseArgs(['--mode','fixture','--issue',issue,'--target',target,'--out','/tmp/brian-review.json']);
 assert.equal(obj.mode,'fixture');
 assert.equal(obj.target,target);
 assert.equal(obj.model,null);
 assert.equal(obj.out,'/tmp/brian-review.json');
});
test('local model cycle requires model name and never defaults to a cloud endpoint',()=>{
 const obj=parseArgs(['--mode','local','--model','qwen2.5-coder:1.5b','--issue',issue,
  '--target',target,'--out','/tmp/brian-review.json']);
 assert.equal(obj.mode,'local');
 assert.equal(obj.model,'qwen2.5-coder:1.5b');
});
test('rejects unknown options, duplicate flags, cloud mode or unauthorized fixture target',()=>{
 for(const args of [
  ['--mode','cloud','--issue',issue,'--target',target,'--out','/tmp/report.json'],
  ['--mode','local','--issue',issue,'--target',target,'--out','/tmp/report.json'],
  ['--mode','fixture','--model','model','--issue',issue,'--target',target,'--out','/tmp/report.json'],
  ['--mode','fixture','--issue',issue,'--target','brain/core/owner-gate.cjs','--out','/tmp/report.json'],
  ['--mode','fixture','--issue',issue,'--target',target,'--out','relative-report.json'],
  ['--mode','fixture','--mode','fixture','--issue',issue,'--target',target,'--out','/tmp/report.json'],
  ['--mode','fixture','--issue',issue,'--target',target,'--out','/tmp/report.json','--token','secrets']
 ])assert.throws(()=>parseArgs(args),/mode|model|fixture|Usage|absolute|option|duplicate/i);
});
