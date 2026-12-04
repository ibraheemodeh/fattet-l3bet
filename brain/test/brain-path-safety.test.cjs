'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loadMemory,authorize}=require('../core/brain.cjs');
const memory=loadMemory();
const branch='brain/independent-lab';
test('Brain rejects control characters in a proposed memory write path',()=>{
 for(const path of ['brain/memory/bad\0file.json','brain/memory/bad\nfile.json','brain/memory/bad\rfile.json']){
  assert.equal(authorize(memory,{kind:'edit-brain-memory',branch,path}).allowed,false,JSON.stringify(path));
 }
 assert.equal(authorize(memory,{kind:'edit-brain-memory',branch,path:'brain/memory/lessons.json'}).allowed,true);
});
