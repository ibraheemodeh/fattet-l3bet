'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readPolicy,validAllocation,summary,suggestedBudget,addCycle}=require('../core/work-allocation.cjs');
const policy=readPolicy();
const sample=(id,gameUnits,brainUnits)=>({
 id,date:'2026-12-03',note:'Documented and tested game and Brian development',
 games:{units:gameUnits,proof:gameUnits?[{branch:'feature/rules-audit-50-20261126',sha:'a'.repeat(40),description:'Completed relevant game code and tests'}]:[]},
 brain:{units:brainUnits,proof:brainUnits?[{branch:'brain/independent-lab',sha:'b'.repeat(40),description:'Completed Brian tool and regression tests'}]:[]}
});
test('90/10 work allocation is explicit and validated',()=>{
 assert.deepEqual(validAllocation(policy).errors,[]);
 assert.deepEqual(suggestedBudget(10),{totalUnits:10,gamesEquivalent:9,brainEquivalent:1,note:'Work shares are targets across repeated cycles; fractional units roll forward.'});
 assert.deepEqual(suggestedBudget(20).brainEquivalent,2);
});
test('Unlogged work is not falsely credited to either side',()=>{
 const s=summary(policy);
 assert.equal(s.totalUnits,0);
 assert.equal(s.actualBrainPercent,null);
 assert.equal(s.metTarget,false);
});
test('Nine game units should be balanced by one Brian unit',()=>{
 const gameOnly=addCycle(policy,sample('cycle-0001',9,0));
 assert.equal(summary(gameOnly).remainingBrainUnits,1);
 const balanced=addCycle(gameOnly,sample('cycle-0002',0,1));
 assert.equal(summary(balanced).actualBrainPercent,10);
 assert.equal(summary(balanced).remainingBrainUnits,0);
 assert.equal(summary(balanced).metTarget,true);
});
test('A critical game fix can temporarily defer Brian work but must show debt',()=>{
 const urgent=addCycle(policy,sample('cycle-0001',19,0));
 assert.equal(summary(urgent).remainingBrainUnits,2);
 assert.equal(summary(urgent).metTarget,false);
});
test('Unverifiable or wrong-branch effort evidence cannot be recorded',()=>{
 const invalid=sample('cycle-0001',9,1);
 invalid.brain.proof[0].branch='main';
 assert.throws(()=>addCycle(policy,invalid),/wrong branch/);
 invalid.brain.proof[0].branch='brain/independent-lab';
 invalid.games.proof=[];
 assert.throws(()=>addCycle(policy,invalid),/missing or contradictory games evidence/);
});
test('Duplicate cycle IDs and invented work totals are rejected',()=>{
 const first=addCycle(policy,sample('cycle-0001',9,1));
 assert.throws(()=>addCycle(first,sample('cycle-0001',9,1)),/duplicate cycle/);
 const zero=sample('cycle-0002',-1,0);
 assert.throws(()=>addCycle(policy,zero),/invalid games effort units/);
});

test('Brian refuses placeholder all-zero SHAs as evidence of real work',()=>{
 const invalid=sample('cycle-0003',9,1);
 invalid.games.proof[0].sha='0'.repeat(40);
 assert.throws(()=>addCycle(policy,invalid),/games proof SHA invalid/);
 invalid.games.proof[0].sha='a'.repeat(40);
 invalid.brain.proof[0].sha='0'.repeat(40);
 assert.throws(()=>addCycle(policy,invalid),/brain proof SHA invalid/);
});

test('Zero credited effort cannot carry misleading commit proof',()=>{
 const invalid=sample('cycle-0004',0,1);
 invalid.games.proof=[{branch:'feature/rules-audit-50-20261126',sha:'a'.repeat(40),description:'Uncredited work must not be presented as completed'}];
 assert.throws(()=>addCycle(policy,invalid),/contradictory games evidence/);
});


test('Brian-heavy effort is not incorrectly marked 90/10 compliant',()=>{
 const brainHeavy=addCycle(policy,sample('cycle-0005',1,9));
 const result=summary(brainHeavy);
 assert.equal(result.actualBrainPercent,90);
 assert.equal(result.metTarget,false,'90% Brian work cannot satisfy 10% allocation');
 assert.equal(result.remainingGamesUnits,80,'show game-side debt rather than hiding overspending');
 const slightOver=addCycle(policy,sample('cycle-0006',9,2));
 assert.equal(summary(slightOver).metTarget,false);
 assert.equal(summary(slightOver).remainingGamesUnits,9);
 const balanced=addCycle(policy,sample('cycle-0007',9,1));
 assert.equal(summary(balanced).metTarget,true);
 assert.equal(summary(balanced).remainingGamesUnits,0);
});

test('Malformed null, array, or numeric cycle entries are rejected without a validator crash',()=>{
 for(const invalidCycle of [null,[],42]){
  const corrupted={...policy,cycles:[invalidCycle]};
  assert.doesNotThrow(()=>validAllocation(corrupted));
  assert.equal(validAllocation(corrupted).ok,false);
  assert.match(validAllocation(corrupted).errors.join('; '),/cycle must be an object/);
 }
});
