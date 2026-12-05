'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Solitaire}=require('../src/engines/puzzles.js');
const START=1_000_000;
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const saved=s=>JSON.stringify(s);

test('Game46: corrupted undo entries cannot pop history, move cards or advance the timed clock',()=>{
 const corrupt=[
  '{not-json',
  'null',
  '42',
  '{}',
  '{"kind":"solitaire","phase":"play","stock":[]}',
  undefined,
  '[]'
 ];
 for(const variant of ['classic','jawaker-timed-practice']){
  for(const [index,entry] of corrupt.entries()){
   const s=Solitaire.create({variant,now:START,rand:seeded(46000+index)});
   Solitaire.draw(s,START+1000);
   assert.equal(s.undos.length,1);
   s.undos[0]=entry;
   const before=saved(s);
   assert.throws(()=>Solitaire.undo(s,START+150000),/سجل تراجع السوليتير غير صالح/);
   assert.equal(saved(s),before,variant+' corrupt entry '+index+' changed match state');
   assert.equal(s.moves,1);
   assert.equal(s.undos.length,1);
  }
 }
});

test('Game46: a malicious __proto__ property in an undo snapshot is rejected before mutation',()=>{
 const s=Solitaire.create({variant:'jawaker-timed-practice',now:START,rand:seeded(4630)});
 Solitaire.draw(s,START+1000);
 const valid=s.undos[0];
 s.undos[0]='{"__proto__":{"polluted":true},'+valid.slice(1);
 const before=saved(s);
 assert.throws(()=>Solitaire.undo(s,START+200000),/سجل تراجع السوليتير غير صالح/);
 assert.equal(saved(s),before);
 assert.equal({}.polluted,undefined);
});

test('Game46: valid serialized undo restores the card layout without rewinding its clock',()=>{
 let s=Solitaire.create({variant:'jawaker-timed-practice',now:START,rand:seeded(4699)});
 const initial=saved(s);
 Solitaire.draw(s,START+2000);
 Solitaire.draw(s,START+4000);
 assert.equal(s.moves,2);
 s=JSON.parse(saved(s));
 Solitaire.undo(s,START+15000);
 assert.equal(s.moves,1);
 assert.equal(s.undos.length,1);
 assert.equal(s.timeRemaining,225);
 Solitaire.undo(s,START+25000);
 assert.equal(s.moves,0);
 assert.equal(s.undos.length,0);
 assert.equal(s.stock.length,24);
 assert.equal(s.waste.length,0);
 assert.equal(s.timeRemaining,215);
 assert.equal(s.deadlineAt,START+240000);
 const restored=JSON.parse(initial);
 assert.deepEqual([s.stock,s.waste,s.tableau,s.foundations],[restored.stock,restored.waste,restored.tableau,restored.foundations]);
});
