'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Rummy=require('../src/engines/rummy');
const Cards=require('../src/engines/cards');
const {harness}=require('./harness.cjs');
const card=id=>Cards.deck().find(c=>c.id===id);
const seeded=n=>()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};

test('Concan partner has exactly four seats with opposite partners',()=>{
 for(const threshold of [51,71]){
  const s=Rummy.create({variant:'concan',partner:true,players:4,openingThreshold:threshold});
  assert.equal(s.partner,true);
  assert.equal(s.hands.length,4);
  assert.equal(s.threshold,threshold);
  assert.deepEqual(s.hands.map(h=>h.length).sort((a,b)=>a-b),[14,14,14,15]);
  for(const players of [2,3,5])assert.throws(()=>Rummy.create({variant:'concan',partner:true,players}),/أربعة لاعبين/);
 }
 assert.equal(Rummy.create({variant:'concan',partner:false,players:3}).partner,false);
 assert.equal(Rummy.create({variant:'hand-partner'}).partner,true);
});

for(const hand of [false,true]){
 test('Concan partner independent team score oracle: hand='+hand,()=>{
  const s=Rummy.create({variant:'concan',partner:true,openingThreshold:71});
  s.phase='meld';s.round=5;s.turn=0;s.turnNumber=11;
  s.opened=[true,false,true,false];
  s.openedTurn=[hand?11:8,null,8,null];s.added=[false,false,false,false];
  s.hands=[[],[card('S2')],[card('D4')],[card('H6')]];
  Rummy.finish(s,0);
  const expected=hand?[-60,200,0,200]:[-30,100,0,100];
  assert.deepEqual(s.history.at(-1).delta,expected);
  assert.deepEqual(s.scores,expected);
  assert.deepEqual(s.winners,[0,2]);
  assert.equal(s.draw,false);
  assert.equal(s.phase,'over');
 });
}

test('Concan partnership UI prompts, persists 51/71, and switches to solo five players',()=>{
 const h=harness();
 h.click('[data-page="library"]');h.click('[data-launch="concan"]');
 assert.equal(h.state().partner,false);
 h.click('[data-concan-partner="team"]');
 assert.equal(h.document.querySelector('dialog').open,true);
 const before=h.state();
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),before);
 h.click('[data-concan-partner="team"]');
 h.click('[data-new-concan-partner="team"]');
 assert.equal(h.state().partner,true);
 assert.equal(h.state().hands.length,4);
 assert.match(h.document.querySelector('.scoreboard').textContent,/أنت وليان/);
 assert.equal(h.document.querySelector('[data-concan-players="2"]').disabled,true);
 h.click('[data-concan-mode="71"]');
 h.click('[data-new-concan-mode="71"]');
 assert.equal(h.state().partner,true);
 assert.equal(h.state().threshold,71);
 h.click('[data-action="restart"]');
 h.click('[data-new-game="concan"]');
 assert.equal(h.state().partner,true);
 assert.equal(h.state().threshold,71);
 const saved=harness(h.storage);
 saved.click('[data-action="resume"]');
 assert.deepEqual(saved.state(),h.state());
 saved.click('[data-concan-partner="solo"]');
 saved.click('[data-new-concan-partner="solo"]');
 assert.equal(saved.state().partner,false);
 assert.equal(saved.state().threshold,71);
 saved.click('[data-concan-players="5"]');
 saved.click('[data-new-concan-players="5"]');
 assert.equal(saved.state().hands.length,5);
 saved.click('[data-concan-partner="team"]');
 saved.click('[data-new-concan-partner="team"]');
 assert.equal(saved.state().hands.length,4);
 assert.equal(saved.state().partner,true);
 assert.deepEqual(saved.errors,[]);
 assert.deepEqual(h.errors,[]);
});

test('Concan partner 51 and 71 bot matches each reach an overall team outcome',()=>{
 for(const threshold of [51,71]){
  let s=Rummy.create({variant:'concan',partner:true,players:4,openingThreshold:threshold,rand:seeded(threshold+175)});
  let moves=0;
  while(s.phase!=='over'&&moves++<30000){
   if(s.phase==='roundEnd')Rummy.next(s);
   else Rummy.bot(s);
   if(moves%73===0)s=JSON.parse(JSON.stringify(s));
   assert.equal(s.hands.length,4);
   assert.equal(s.partner,true);
   assert.equal(s.threshold,threshold);
   assert.ok(s.scores.every(Number.isFinite));
  }
  assert.equal(s.phase,'over','Concan partner '+threshold+' failed to complete in '+moves+' actions');
  assert.equal(s.round,5);
  assert.equal(s.history.length,5);
  assert.ok(s.draw||[0,1].includes(s.winners[0]));
  assert.ok(s.draw||s.winners.length===2);
  if(!s.draw)assert.equal(s.winners[1],s.winners[0]+2);
 }
});
