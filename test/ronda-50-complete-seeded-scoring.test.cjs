'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Ronda=require('../src/engines/ronda');

function rng(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
const clone=s=>JSON.parse(JSON.stringify(s));
function complete(seed){
 const rand=rng(seed);let s=Ronda.create({rand}),steps=0;
 assert.equal(s.table.length,4);
 assert.equal(s.hands.length,2);
 assert.deepEqual(s.hands.map(h=>h.length),[3,3]);
 while(s.phase!=='over'&&steps++<50){
  const pre=s.moves,player=s.turn;
  Ronda.bot(s,rand);
  assert.equal(s.moves,pre+1,'bot did not play exactly one card seed '+seed);
  assert.equal(s.last.p,player);
  const all=[...s.stock,...s.table,...s.hands.flat(),...s.captured.flat()];
  assert.equal(all.length,40,'lost cards in Ronda seed '+seed);
  assert.equal(new Set(all.map(c=>c.id)).size,40,'duplicate Ronda cards seed '+seed);
  if(steps%7===0)s=clone(s);
 }
 assert.equal(s.phase,'over','Ronda failed to finish seed '+seed);
 assert.equal(steps,36,'40-card deal must have 36 plays seed '+seed);
 assert.equal(s.moves,36);
 assert.equal(s.stock.length,0);
 assert.equal(s.table.length,0);
 assert.deepEqual(s.hands.map(h=>h.length),[0,0]);
 assert.equal(s.captured[0].length+s.captured[1].length,40);
 const score=s.captured.map((cards,p)=>cards.length+s.bonus[p]);
 assert.deepEqual(s.scores,score,'independent card-count/bonus oracle seed '+seed);
 const winners=score[0]===score[1]?[0,1]:[score[0]>score[1]?0:1];
 assert.deepEqual(s.winners,winners);
 assert.equal(s.draw,winners.length===2);
 assert.deepEqual(clone(s),s);
 return {scores:s.scores,winners:s.winners,bonus:s.bonus,steps,final:s};
}
test('Ronda: 50 seeded completed 40-card matches with conservation and independent scoring',()=>{
 for(let seed=1;seed<=50;seed++){
  const id=500000+seed*3571;
  const a=complete(id);
  if(seed<=5)assert.deepEqual(a,complete(id),'Ronda seed replay not stable '+id);
 }
});
test('Ronda: adjacent capture follows 7 to 10, skips unused 8 and 9, and respects gaps',()=>{
 const s=Ronda.create({rand:rng(17)});
 const card=(r,suit)=>({id:suit+r,s:suit,r,ronda:true});
 s.table=[card(6,'S'),card(7,'D'),card(10,'C'),card(12,'H')];
 assert.deepEqual(Ronda.capture(s,card(6,'H')).sort(),['S6','D7','C10'].sort());
 assert.deepEqual(Ronda.capture(s,card(7,'H')).sort(),['D7','C10'].sort());
 assert.deepEqual(Ronda.capture(s,card(11,'H')),[]);
});
test('Ronda: an illegal card or opponent turn leaves all game zones unchanged',()=>{
 const s=Ronda.create({rand:rng(19)});
 const original=JSON.stringify(s);
 assert.throws(()=>Ronda.play(s,1,s.hands[1][0].id),/ليست ورقتك/);
 assert.equal(JSON.stringify(s),original);
 assert.throws(()=>Ronda.play(s,0,'fake-card'),/ليست ورقتك/);
 assert.equal(JSON.stringify(s),original);
});
