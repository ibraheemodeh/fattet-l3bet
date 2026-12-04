'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {parseArgs}=require('../bin/local-brain.cjs');
test('requires explicit local model, issue, file and output path',()=>{
 const p=parseArgs(['--model','qwen2.5-coder:7b','--issue','Fix a regression in CI evidence',
  '--target','brain/adapters/github-evidence.cjs','--out','/tmp/brian-proposal.json']);
 assert.equal(p.model,'qwen2.5-coder:7b');
 assert.equal(p.target,'brain/adapters/github-evidence.cjs');
 assert.equal(p.output,'/tmp/brian-proposal.json');
});
test('refuses duplicate or unexpected CLI switches and missing settings',()=>{
 for(const args of [
  ['--model','x'],['--url','https://example.com'],['--model','x','--model','y'],
  ['--model','q','--target','brain/adapters/github-evidence.cjs','--out','/tmp/x'],
  ['--model','q','--issue','something','--target','brain/adapters/github-evidence.cjs','--out','relative.json']
 ])assert.throws(()=>parseArgs(args),/Usage|duplicate|absolute|missing|Unknown/i);
});
