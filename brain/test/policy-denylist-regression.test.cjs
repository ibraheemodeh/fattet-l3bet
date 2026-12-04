'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loadMemory,authorize}=require('../core/brain.cjs');

test('blocked operations remain denied even if injected into allowedOperations',()=>{
 const memory=loadMemory();
 for(const kind of memory.policy.blockedOperations){
  const changed=structuredClone(memory);
  changed.policy.allowedOperations.push(kind);
  assert.equal(authorize(changed,{kind}).allowed,false,`blocked operation must remain denied: ${kind}`);
 }
});
