'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engines/individual.js');
const {harness}=require('./harness.cjs');
const key='fattet-l3bet-v1';
function saved(s){return new Map([[key,JSON.stringify({version:1,profile:{name:'QA'},records:[],favorites:[],active:{id:'syrian',key:'test',state:s,recorded:false}})]]);}
test('Game02: valid initial Syrian session survives a reload',()=>{
 const s=E.create({variant:'syrian',dealer:3,rand:()=>.5});
 assert.equal(E.validSaved(s),true);
 const h=harness(saved(s));
 assert.deepEqual(h.state(),s);
 assert.deepEqual(h.errors,[]);
});
test('Game02: duplicate forged card in stored hand is rejected without discarding profile',()=>{
 const s=E.create({variant:'syrian',dealer:3,rand:()=>.5});
 s.hands[1][0]={...s.hands[0][0]};
 assert.equal(E.validSaved(s),false);
 const h=harness(saved(s));
 assert.equal(h.eval('data.active'),null,'the recovered in-memory session must be discarded');
 assert.equal(h.eval('data.profile.name'),'QA');
 assert.deepEqual(h.errors,[]);
});
test('Game02: malformed trick ownership and impossible card count are rejected',()=>{
 const s=E.create({variant:'syrian',dealer:3,rand:()=>.5});
 s.phase='play';s.trick=[{p:5,card:s.hands[0].pop()}];
 assert.equal(E.validSaved(s),false);
 s.trick[0].p=0;
 // Valid opening play requires a completed auction and the next player's turn.
 s.bids=[2,3,3,3];s.turn=1;
 assert.equal(E.validSaved(s),true);
 s.tricks[0]=1;
 assert.equal(E.validSaved(s),false);
});

test('Game02: 40 complete matches have valid saves at every engine transition',()=>{
 const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 let seen=0,finished=0;
 for(let seed=1;seed<=40;seed++){
  const rand=rng(seed*997),s=E.create({variant:'syrian',randomDealer:true,rand});
  for(let step=0;step<60000;step++){
   assert.equal(E.validSaved(s),true,'seed '+seed+', phase '+s.phase+', step '+step);
   seen++;
   if(s.phase==='over'){finished++;break;}
   if(s.phase==='roundEnd')E.next(s,rand);else E.bot(s,rand);
  }
 }
 assert.equal(finished,40);
 assert.ok(seen>30000);
});
test('Game02: forged bid order, false turn and incorrect revealed trump are rejected',()=>{
 const initial=E.create({variant:'syrian',dealer:3,rand:()=>.5});
 const copy=()=>JSON.parse(JSON.stringify(initial));
 for(const edit of [
  s=>s.turn=1,
  s=>s.trump='BAD',
  s=>s.revealed.id='S99',
  s=>s.bids[2]=3,
  s=>{s.history=[{round:1,bids:[2,2,2,5],tricks:[2,2,2,7],delta:[2,2,2,5],scores:[2,2,2,5]}];},
  s=>s.lastTrick=[{p:0,card:s.hands[0][0]},{p:1,card:s.hands[1][0]},{p:2,card:s.hands[2][0]},{p:3,card:s.hands[3][0]}]
 ]){const s=copy();edit(s);assert.equal(E.validSaved(s),false,'accepted a forged opening save');}
});
test('Game02: real offline launcher ignores forged Syrian turn and preserves records',()=>{
 const starter=harness();starter.click('[data-page="library"]');starter.click('[data-launch="syrian"]');
 const record=JSON.parse(starter.storage.get(key));
 record.profile.name='محفوظ';record.records=[{id:'syrian',won:true}];
 record.active.state.turn=(record.active.state.turn+2)%4;
 const loaded=harness(new Map([[key,JSON.stringify(record)]]));
 assert.equal(loaded.eval('data.active'),null,'forged session must not reach the live UI');
 assert.equal(loaded.eval('data.profile.name'),'محفوظ');
 assert.equal(loaded.eval('data.records.length'),1);
 assert.deepEqual(loaded.errors,[]);
});
