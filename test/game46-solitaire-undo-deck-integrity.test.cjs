'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Solitaire}=require('../src/engines/puzzles.js');
const START=1_000_000;
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const clone=v=>JSON.parse(JSON.stringify(v));
const cards=s=>[...s.stock,...s.waste,...s.tableau.flat(),...s.foundations.flat()];
const scenarios={
 duplicate(snapshot){snapshot.stock[1]={...snapshot.stock[0]};},
 missing(snapshot){snapshot.stock.pop();},
 extra(snapshot){snapshot.stock.push({...snapshot.stock[0]});},
 wrongId(snapshot){snapshot.stock[0].id='X9';},
 wrongSuit(snapshot){snapshot.stock[0].s='X';},
 badRank(snapshot){snapshot.stock[0].r=15;snapshot.stock[0].id=snapshot.stock[0].s+15;},
 badVisibility(snapshot){snapshot.stock[0].up='true';},
 nullCard(snapshot){snapshot.stock[0]=null;},
 primitiveCard(snapshot){snapshot.stock[0]='S2';}
};
for(const variant of ['classic','jawaker-timed-practice']){
 test('Game46: forged undo deck must never restore, advance clock or pop history ('+variant+')',()=>{
  for(const [index,[name,mutate]] of Object.entries(scenarios).entries()){
   const s=Solitaire.create({variant,now:START,rand:rng(index+16001)});
   Solitaire.draw(s,START+1000);
   const snapshot=JSON.parse(s.undos.at(-1));
   mutate(snapshot);
   s.undos[s.undos.length-1]=JSON.stringify(snapshot);
   const before=JSON.stringify(s);
   assert.throws(()=>Solitaire.undo(s,START+200000),/سجل تراجع السوليتير غير صالح/,name);
   assert.equal(JSON.stringify(s),before,name+' mutated timed game state');
   assert.equal(s.moves,1);
   assert.equal(s.undos.length,1);
   assert.equal(cards(s).length,52);
   assert.equal(new Set(cards(s).map(c=>c.id)).size,52);
  }
 });
}
test('Game46: valid undo preserves all 52 physical cards after save/resume on 100 seeded deals',()=>{
 for(let seed=1;seed<=100;seed++){
  let s=Solitaire.create({variant:'jawaker-timed-practice',now:START,rand:rng(seed+19000)});
  const original=clone(s);
  for(let step=1;step<=55;step++){
   Solitaire.draw(s,START+step*1000);
   if(step%11===0)s=clone(s);
  }
  for(let step=55;step>0;step--){
   Solitaire.undo(s,START+60000);
   assert.equal(s.undos.length,step-1,'undo count seed '+seed);
   assert.equal(cards(s).length,52);
   assert.equal(new Set(cards(s).map(c=>c.id)).size,52);
  }
  assert.deepEqual([s.stock,s.waste,s.tableau,s.foundations],[original.stock,original.waste,original.tableau,original.foundations],'restored deck seed '+seed);
  assert.equal(s.deadlineAt,original.deadlineAt);
  assert.equal(s.timeRemaining,180);
 }
});
