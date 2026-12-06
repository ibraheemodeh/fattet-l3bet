const {test}=require('node:test');
const assert=require('node:assert/strict');
const Basra=require('../src/engines/basra');
const C=require('../src/engines/cards');
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function inventory(s){const all=[...s.hands.flat(),...s.stock,...s.table,...s.captured.flat()];assert.equal(all.length,52);assert.equal(new Set(all.map(c=>c.id)).size,52);}
for(const seed of [7,13,19,31,43,59,71,83,97,109,127,149]){
 test('Jawaker Basra full match with legal capture, card conservation and scoring: seed '+seed,()=>{
  const original=C.shuffle;C.shuffle=deck=>original(deck,seeded(seed));
  try{
   const s=Basra.create({target:121});
   let steps=0,rounds=0,prevScore=0;
   while(s.phase!=='over'&&steps++<1800){
    inventory(s);
    if(s.phase==='roundEnd'){
     assert.equal(s.history.length,++rounds);
     assert.equal(s.captured.reduce((n,h)=>n+h.length,0),52);
     Basra.next(s);
     continue;
    }
    assert.equal(s.phase,'play');
    assert.ok([0,1].includes(s.turn));
    const legal=Basra.legal(s,s.turn);
    assert.ok(legal.length>0);
    if(steps%11===0){const restored=JSON.parse(JSON.stringify(s));assert.deepEqual(restored,s);}
    const before=s.hands[s.turn].length;
    Basra.bot(s);
    assert.ok(s.hands.flat().length<=before+7);
    assert.ok(s.scores.every(v=>v>=0&&Number.isInteger(v)));
    assert.ok(s.scores.reduce((a,b)=>a+b,0)>=prevScore);
    prevScore=s.scores.reduce((a,b)=>a+b,0);
   }
   assert.equal(s.phase,'over','Basra stalled seed '+seed);
   assert.equal(s.winners.length,1);
   assert.ok(s.history.length>=1);
   assert.ok(s.history.every(h=>h.delta.length===2&&h.delta.every(v=>Number.isInteger(v)&&v>=0)));
  }finally{C.shuffle=original;}
 });
}
test('Jawaker Basra tie of 26-26: bank majority bonus only, no scores that round',()=>{
 const s=Basra.create();s.stock=[];s.hands=[[],[]];s.table=[];
 const cards=C.deck();
 s.captured=[cards.slice(0,26),cards.slice(26)];s.basras=[2,0];
 Basra.scoreRound(s);
 assert.deepEqual(s.scores,[0,0]);assert.equal(s.carry,30);assert.equal(s.phase,'roundEnd');
 const next=Basra.create();next.carry=s.carry;next.stock=[];next.hands=[[],[]];next.table=[];
 next.captured=[cards.slice(0,27),cards.slice(27)];next.basras=[0,0];
 Basra.scoreRound(next);
 assert.equal(next.carry,0);assert.equal(next.history[0].delta[0]>=60,true);
});
