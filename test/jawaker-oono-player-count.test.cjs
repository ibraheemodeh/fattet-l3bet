'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/engines/cards.js');
const Oono=require('../src/engines/oono.js');

for (const variant of ['oono','oono-plus']) {
 for (const players of [2,3,4]) {
  test(variant+' creates and rotates '+players+' players without invalid turns',()=>{
   const s=Oono.create({variant,players,rand:()=>0.42});
   assert.equal(s.hands.length,players);
   assert.equal(s.scores.length,players);
   assert.equal(s.hands.every(h=>h.length===7),true);
   s.hands.forEach((h,i)=>{assert.equal(h.length,7);});
   s.turn=players-1;
   s.drawn='held';
   Oono.act(s,s.turn,'pass');
   assert.equal(s.turn,0);
   s.direction=-1;
   s.drawn='held';
   Oono.act(s,0,'pass');
   assert.equal(s.turn,players-1);
  });
 }
}
test('two-player reverse skips opponent and keeps current player',()=>{
 const s=Oono.create({variant:'oono-plus',players:2,rand:()=>0.42});
 s.hands[0]=[{id:'reverse',color:'red',value:'reverse'},{id:'other',color:'blue',value:'5'}];
 s.discard=[{id:'top',color:'red',value:'9'}];s.color='red';s.turn=0;
 Oono.play(s,0,'reverse');
 assert.equal(s.turn,0);
});
