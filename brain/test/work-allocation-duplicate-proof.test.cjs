'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readPolicy,addCycle,summary}=require('../core/work-allocation.cjs');
const policy=readPolicy();
function cycle(id, sha){
 return {
  id,date:'2026-12-04',note:'Documented code improvement with independently reviewed evidence',
  games:{units:0,proof:[]},
  brain:{units:1,proof:[{branch:'brain/independent-lab',sha,description:'Implemented and verified Brain code improvement'}]}
 };
}
test('one SHA cannot be credited across multiple effort cycles',()=>{
 const first=addCycle(policy,cycle('cycle-0010','a'.repeat(40)));
 assert.throws(()=>addCycle(first,cycle('cycle-0011','a'.repeat(40))),/duplicate work evidence/);
 assert.equal(summary(first).brainUnits,1);
});
test('one SHA cannot be credited twice within one effort cycle',()=>{
 const duplicate=cycle('cycle-0012','b'.repeat(40));
 duplicate.brain.proof.push({...duplicate.brain.proof[0]});
 assert.throws(()=>addCycle(policy,duplicate),/duplicate work evidence/);
});
test('different proof SHAs stay valid as separate efforts',()=>{
 const first=addCycle(policy,cycle('cycle-0013','c'.repeat(40)));
 const second=addCycle(first,cycle('cycle-0014','d'.repeat(40)));
 assert.equal(summary(second).brainUnits,2);
});
