'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Solitaire}=require('../src/engines/puzzles');

const seeded=value=>()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296;};
const allCards=s=>[...s.stock,...s.waste,...s.tableau.flat(),...s.foundations.flat()];
test('Solitaire: fifty deterministic complete deals conserve all cards and recover from undo',()=>{
 for(let seed=1;seed<=50;seed++){
  const make=()=>Solitaire.create({rand:seeded(seed)});
  const s=make(),expected=make();
  assert.deepEqual(s,expected,'non-reproducible deal seed '+seed);
  assert.equal(s.stock.length,24);
  assert.deepEqual(s.tableau.map(col=>col.length),[1,2,3,4,5,6,7]);
  for(let column=0;column<7;column++){
   const cards=s.tableau[column];
   assert.equal(cards.filter(c=>c.up).length,1);
   assert.equal(cards.at(-1).up,true);
  }
  assert.equal(allCards(s).length,52);
  assert.equal(new Set(allCards(s).map(c=>c.id)).size,52);
  const before=JSON.parse(JSON.stringify(s));
  Solitaire.draw(s);
  assert.equal(s.waste.length,3);
  assert.equal(allCards(s).length,52);
  Solitaire.undo(s);
  assert.deepEqual(s,before,'undo did not restore seed '+seed);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 }
});

test('Solitaire: stock recycling preserves deck and applies penalty only after third recycle',()=>{
 const s=Solitaire.create({rand:seeded(81)});
 for(let pass=1;pass<=4;pass++){
  for(let draw=0;draw<8;draw++)Solitaire.draw(s);
  assert.equal(s.stock.length,0,'stock not exhausted pass '+pass);
  assert.equal(s.waste.length,24,'waste mismatch pass '+pass);
  Solitaire.draw(s);
  assert.equal(s.stock.length,24);
  assert.equal(s.waste.length,0);
  assert.equal(s.recycles,pass);
  assert.equal(s.penalty,pass>3?20:0);
  assert.equal(allCards(s).length,52);
  assert.equal(new Set(allCards(s).map(c=>c.id)).size,52);
 }
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
});
