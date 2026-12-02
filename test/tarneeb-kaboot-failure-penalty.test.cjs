'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Tarneeb=require('../src/engines/tarneeb.js');

const clone=s=>JSON.parse(JSON.stringify(s));
const rand=()=>0.42;

function failedKabootPlayedThrough(){
 const s=Tarneeb.create({dealer:3,target:61,rand});
 Tarneeb.bid(s,0,13);
 assert.equal(s.phase,'trump','bid 13 closes auction immediately');
 Tarneeb.trump(s,0,'S');
 let actions=0;
 while(s.phase==='play'||s.phase==='collect'){
  if(++actions>100)throw Error('Tarneeb round did not finish');
  if(s.phase==='collect')Tarneeb.collect(s);
  else {
   const card=Tarneeb.legal(s)[0];
   assert.ok(card,'each turn must have a legal card');
   Tarneeb.play(s,s.turn,card);
  }
 }
 assert.equal(s.phase,'roundEnd');
 assert.equal(s.tricks[0]+s.tricks[1],13);
 assert.ok(s.tricks[0]<13,'deterministic deal must fail bid 13');
 assert.equal(s.history.length,1);
 return s;
}

test('owner-approved failed bid 13 subtracts 13, not 16, and persists as v3',()=>{
 const s=failedKabootPlayedThrough();
 assert.deepEqual(s.history[0].delta,[-13,s.tricks[1]]);
 assert.equal(s.scores[0],-13);
 assert.equal(s.history[0].scoringRule,'individual-13-v3');
 assert.equal(Tarneeb.validSaved(clone(s)),true,
  'completed live round must be restorable with new penalty');
 const falsified=clone(s);
 falsified.scores[0]=-16;
 falsified.history[0].delta[0]=-16;
 falsified.history[0].scores[0]=-16;
 assert.equal(Tarneeb.validSaved(falsified),false,
  'new version may not accept an old -16 result as a valid v3 scoring history');
});

test('existing v2 and pre-version saved histories retain their earned scores',()=>{
 const s=failedKabootPlayedThrough();
 const old=clone(s);
 old.scores[0]=-16;
 old.history[0].delta[0]=-16;
 old.history[0].scores[0]=-16;
 old.history[0].scoringRule='individual-13-v2';
 assert.equal(Tarneeb.validSaved(clone(old)),true,
  'historical v2 result must remain verifiable without rewriting saved scores');
 const legacy=clone(old);
 delete legacy.history[0].scoringRule;
 assert.equal(Tarneeb.validSaved(legacy),true,
  'pre-version scoring records also remain loadable');
 Tarneeb.next(old,rand);
 assert.equal(old.round,2);
 assert.equal(Tarneeb.validSaved(clone(old)),true,
  'a new deal must preserve old scored history after restore');
});
