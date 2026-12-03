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

test('owner latest decision: failed bid 13 deducts 16 and new rounds are v4',()=>{
 const s=failedKabootPlayedThrough();
 assert.deepEqual(s.history[0].delta,[-16,s.tricks[1]]);
 assert.equal(s.scores[0],-16);
 assert.equal(s.history[0].scoringRule,'individual-13-v4');
 assert.equal(Tarneeb.validSaved(clone(s)),true,
  'completed round with -16 must restore using the current scoring version');
 const forged=clone(s);
 forged.scores[0]=-13;
 forged.history[0].delta[0]=-13;
 forged.history[0].scores[0]=-13;
 assert.equal(Tarneeb.validSaved(forged),false,
  'a new v4 round must not accept the superseded -13 penalty');
});

test('historical v3 -13 and v2/legacy -16 rounds retain saved scores',()=>{
 const s=failedKabootPlayedThrough();
 const v3=clone(s);
 v3.scores[0]=-13;
 v3.history[0].delta[0]=-13;
 v3.history[0].scores[0]=-13;
 v3.history[0].scoringRule='individual-13-v3';
 assert.equal(Tarneeb.validSaved(v3),true,
  'existing v3 -13 score must remain valid after upgrading');
 const v2=clone(s);
 v2.history[0].scoringRule='individual-13-v2';
 assert.equal(Tarneeb.validSaved(v2),true,'existing v2 -16 score must remain valid');
 const legacy=clone(v2);
 delete legacy.history[0].scoringRule;
 assert.equal(Tarneeb.validSaved(legacy),true,
  'pre-version -16 history must remain loadable');
 Tarneeb.next(v3,rand);
 assert.equal(v3.round,2);
 assert.equal(Tarneeb.validSaved(clone(v3)),true,
  'new deal must preserve previous -13 result unchanged');
});
