'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engines/individual.js');

const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const clone=s=>JSON.parse(JSON.stringify(s));

test('Game02 saved opening cannot forge round or redeal counters',()=>{
 const s=E.create({variant:'syrian',dealer:3,rand:rng(221)});
 assert.equal(E.validSaved(s),true);
 for(const tamper of [x=>x.round++,x=>x.redeals++]){
  const forged=clone(s);tamper(forged);
  assert.equal(E.validSaved(forged),false,'incorrect opening counters accepted');
 }
});

test('Game02 saved low-bid redeal matches actual round and redeal count',()=>{
 const random=rng(222),s=E.create({variant:'syrian',dealer:3,rand:random});
 for(let i=0;i<4;i++)E.bid(s,s.turn,2,random);
 assert.equal(s.round,2);
 assert.equal(s.redeals,1);
 assert.equal(s.history.length,0);
 assert.equal(E.validSaved(s),true);
 for(const tamper of [x=>x.round++,x=>x.redeals++]){
  const forged=clone(s);tamper(forged);
  assert.equal(E.validSaved(forged),false,'forged post-redeal counters accepted');
 }
});

test('Game02 completed round and next deal keep consistent save chronology',()=>{
 const random=rng(223),s=E.create({variant:'syrian',dealer:3,rand:random});
 for(let i=0;i<4;i++)E.bid(s,s.turn,2,random); // low sum => a genuine redeal
 for(let i=0;i<4;i++)E.bid(s,s.turn,3,random); // sum 12 => play
 for(let step=0;step<100&&s.phase!=='roundEnd';step++)E.bot(s,random);
 assert.equal(s.phase,'roundEnd');
 assert.equal(s.round,2);
 assert.equal(s.history.length,1);
 assert.equal(s.redeals,1);
 assert.equal(E.validSaved(s),true);
 const forged=clone(s);forged.round=3;
 assert.equal(E.validSaved(forged),false,'completed round with inflated number accepted');
 E.next(s,random);
 assert.equal(s.round,3);
 assert.equal(E.validSaved(s),true);
 const wrongRedeals=clone(s);wrongRedeals.redeals=0;
 assert.equal(E.validSaved(wrongRedeals),false,'next round lost previously recorded redeal');
});
