'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Basra=require('../src/engines/basra');

function seeded(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
const clone=s=>JSON.parse(JSON.stringify(s));
const cardCount=s=>[...s.hands.flat(),...s.stock,...s.table,...s.captured.flat()];

function independentRoundScore(s,previousCarry){
 const counts=s.captured.map(p=>p.length);
 assert.equal(counts[0]+counts[1],52,'a scored round must conserve 52 captured cards');
 if(counts[0]===26&&counts[1]===26){
  return {delta:[0,0],carry:previousCarry+30};
 }
 const majority=counts.findIndex(n=>n>=27);
 assert.notEqual(majority,-1,'no clear card majority');
 const delta=s.captured.map((pile,p)=>{
  const court=pile.filter(c=>c.r===14||c.r===11).length;
  const clubsTwo=pile.filter(c=>c.r===2&&c.s==='C').length*2;
  const diamondTen=pile.filter(c=>c.r===10&&c.s==='D').length*3;
  return court+clubsTwo+diamondTen+s.basras[p]*10+(p===majority?30+previousCarry:0);
 });
 return {delta,carry:0};
}

function playWholeMatch(seed){
 const random=seeded(seed);
 let s=Basra.create({rand:random});
 let steps=0,rounds=0,previousScores=[0,0],previousCarry=0;
 while(s.phase!=='over'&&steps++<16000){
  if(s.phase==='roundEnd'){
   assert.equal(s.history.length,rounds+1);
   Basra.next(s,random);
   rounds++;
   continue;
  }
  Basra.bot(s);
  const all=cardCount(s);
  assert.equal(all.length,52,'card loss seed '+seed+' step '+steps);
  assert.equal(new Set(all.map(c=>c.id)).size,52,'duplicate card seed '+seed+' step '+steps);
  if(s.phase==='roundEnd'||s.phase==='over'){
   const expected=independentRoundScore(s,previousCarry);
   const recorded=s.history.at(-1);
   assert.deepEqual(recorded.delta,expected.delta,'official scoring oracle mismatch seed '+seed+' round '+s.round);
   assert.equal(s.carry,expected.carry,'26-26 tie carry wrong at seed '+seed);
   assert.deepEqual(s.scores,previousScores.map((v,p)=>v+expected.delta[p]));
   previousScores=[...s.scores];
   previousCarry=expected.carry;
  }
  if(steps%41===0)s=clone(s);
 }
 assert.equal(s.phase,'over','Basra stalled at seed '+seed+' after '+steps+' steps');
 assert.ok(s.scores[s.winners[0]]>=121);
 assert.ok(s.scores[s.winners[0]]>s.scores[1-s.winners[0]]);
 assert.equal(s.history.length,rounds+1);
 assert.ok(s.history.length>0);
 assert.deepEqual(clone(s),s);
 return {scores:s.scores,winners:s.winners,history:s.history,steps,rounds,final:s};
}

test('Basra: 50 complete deterministic matches with official independent scoring oracle',()=>{
 for(let seed=1;seed<=50;seed++){
  const id=119000+seed;
  const first=playWholeMatch(id);
  if(seed<=5)assert.deepEqual(first,playWholeMatch(id),'match changed on replay seed '+id);
 }
});
