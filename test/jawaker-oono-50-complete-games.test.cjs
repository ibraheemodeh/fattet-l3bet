'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/engines/cards.js');
const Oono=require('../src/engines/oono.js');
const rng=(seed)=>()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t^=t+Math.imul(t^(t>>>7),61|t);return((t^(t>>>14))>>>0)/4294967296;};
for(const variant of ['oono','oono-plus'])for(const players of [2,3,4]){
 test('complete reproducible games: '+variant+' / '+players+' players / 50 seeds',()=>{
  for(let seed=1;seed<=50;seed++){
   const s=Oono.create({variant,players,rand:rng(seed*7919+players)});
   const ids=Oono.deck().map(c=>c.id), initial=new Set(ids);
   assert.equal(initial.size,108);
   for(let step=0;step<5000&&s.phase!=='over';step++){
    const before=s.moves;
    Oono.bot(s);
    assert.ok(['play','color','over'].includes(s.phase),'invalid phase at seed '+seed);
    assert.ok(s.turn>=0&&s.turn<players,'invalid turn at seed '+seed);
    assert.equal(s.hands.length,players);
    assert.equal(s.hands.reduce((n,h)=>n+h.length,0)+s.stock.length+s.discard.length,108,'card conservation seed '+seed+' step '+step);
    const all=[...s.hands.flat(),...s.stock,...s.discard].map(c=>c.id);
    assert.equal(new Set(all).size,108,'duplicate or missing cards seed '+seed+' step '+step);
    assert.ok(all.every(id=>initial.has(id)),'unknown card seed '+seed);
    assert.ok(s.moves>=before,'moves decreased');
   }
   assert.equal(s.phase,'over','game did not terminate: '+variant+'/'+players+' seed '+seed);
   assert.equal(s.scores.length,players);
   assert.ok(s.scores.every(Number.isFinite));
   assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
  }
 });
}
