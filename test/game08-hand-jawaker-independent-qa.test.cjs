'use strict';
/* Game08: official Jawaker Hand solo rules, independent fixtures:
 * https://blog.jawaker.com/hand-rules/
 * 2-5 players, 2 decks + 2 jokers, 14+1, opening 51, five rounds,
 * win -30, unopened losers +100, all-hand doubles round penalties. */
const {test}=require('node:test'),assert=require('node:assert/strict');
const R=require('../src/engines/rummy.js');
function seeded(n){return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
const card=(id,r,s)=>({id,r,s}), joker=(id)=>({id,r:16,s:'R',joker:true});
function conserved(s){
 const all=[...s.hands.flat(),...s.stock,...s.discard,
  ...s.melds.flatMap(g=>g.cards),...s.pending.flatMap(g=>g.cards)];
 assert.equal(all.length,106,'106-card physical deck conservation');
 assert.equal(new Set(all.map(c=>c.id)).size,106,'duplicate physical card');
 assert.equal(all.filter(c=>c.joker).length,2);
}
test('Game08: 500 seeded 106-card deals for 2..5 players, 14+1 dealer-right',()=>{
 for(let n=1;n<=500;n++){
  const players=2+(n%4),s=R.create({variant:'hand',players,rand:seeded(n*109)});
  assert.equal(s.partner,false);
  assert.equal(s.phase,'discardFirst');assert.equal(s.turn,0);
  assert.equal(s.players,players);
  assert.deepEqual(s.hands.map(h=>h.length),
   Array.from({length:players},(_,i)=>i===0?15:14));
  assert.equal(s.stock.length,105-14*players);
  assert.ok(s.scores.every(x=>x===0));conserved(s);
 }
 for(const players of [1,6,0,-1,2.5])
  assert.throws(()=>R.create({variant:'hand',players}));
});
test('Game08: groups require 3 cards, same-suit runs or distinct-suit sets, first opening >=51',()=>{
 const s=R.create({variant:'hand',players:4});s.phase='meld';s.turn=0;
 const small=[card('S3',3,'S'),card('S4',4,'S'),card('S5',5,'S')];
 const set=[card('H10',10,'H'),card('D10',10,'D'),card('C10',10,'C')];
 const run=[card('S11',11,'S'),card('S12',12,'S'),card('S13',13,'S')];
 assert.equal(R.analyze(s,small).value,12);
 assert.equal(R.analyze(s,set).value,30);assert.equal(R.analyze(s,run).value,30);
 assert.equal(R.analyze(s,[card('S4',4,'S'),card('D5',5,'D'),card('H6',6,'H')]),null);
 assert.equal(R.analyze(s,[card('S9',9,'S'),card('S10',10,'S')]),null);
 assert.equal(R.analyze(s,[card('D8',8,'D'),card('H8',8,'H'),card('D8copy',8,'D')]),null);
 s.hands[0]=[...small,card('H2',2,'H')];R.stage(s,0,small.map(c=>c.id));
 assert.throws(()=>R.commit(s,0),/51/);assert.equal(s.opened[0],false);
 R.cancel(s,0);assert.equal(s.hands[0].length,4);
 s.hands[0]=[...set,...run,card('H2',2,'H')];
 R.stage(s,0,set.map(c=>c.id));R.stage(s,0,run.map(c=>c.id));R.commit(s,0);
 assert.equal(s.opened[0],true);assert.equal(s.melds.length,2);
 assert.equal(s.hands[0].length,1);
});
test('Game08: natural card replaces correctly assigned Joker in an opponent meld',()=>{
 const s=R.create({variant:'hand',players:2});
 const w=joker('RJ0'),a=card('H13',13,'H'),b=card('H14',14,'H');
 const model=R.analyze(s,[a,b,w]);
 assert.equal(model.type,'run');assert.equal(model.value,31);
 const assigned=model.assigned.find(c=>c.id===w.id);
 assert.equal(assigned.r,12);assert.equal(assigned.s,'H');
 s.phase='meld';s.turn=0;s.opened[0]=true;
 s.melds=[{owner:1,cards:[a,b,w],model}];
 s.hands[0]=[card('H12',12,'H'),card('S2',2,'S')];
 R.replace(s,0,0,'RJ0',['H12']);
 assert.equal(s.hands[0].some(c=>c.id==='RJ0'),true);
 assert.equal(s.melds[0].cards.some(c=>c.joker),false);
});
test('Game08: fire requires meld, reject wrong draw source, every turn ends with discard',()=>{
 const s=R.create({variant:'hand',players:3});
 R.discard(s,s.turn,s.hands[s.turn][0].id);
 assert.equal(s.phase,'draw');assert.equal(s.turn,1);
 const before=JSON.stringify(s);
 assert.throws(()=>R.draw(s,1,'not-a-deck'),/مصدر السحب/);
 assert.equal(JSON.stringify(s),before);
 s.opened[1]=false;s.hands[1]=[card('H2',2,'H'),card('D3',3,'D')];
 assert.deepEqual(R.choices(s,1).map(x=>x.id),['draw:stock']);
 assert.throws(()=>R.draw(s,1,'discard'),/السحب من النار/);
 R.draw(s,1,'stock');assert.equal(s.phase,'meld');
 R.discard(s,1,s.hands[1][0].id);
 assert.equal(s.turn,2);assert.equal(s.phase,'draw');
});
test('Game08: independent scoring for every seat and 2..5 players, Hand win doubles all',()=>{
 const pts=c=>c.joker?15:c.r===14?11:Math.min(10,c.r);
 for(let players=2;players<=5;players++)for(let winner=0;winner<players;winner++)
 for(const allHand of [false,true]){
  const s=R.create({variant:'hand',players});
  s.hands=Array.from({length:players},(_,p)=>p===winner?[]:[
   card('A-'+p,14,'S'),card('Q-'+p,12,'D'),joker('J-'+p)]);
  s.opened=Array.from({length:players},(_,p)=>p%2===0);
  s.openedTurn=Array(players).fill(null);
  s.openedTurn[winner]=allHand?8:2;s.turnNumber=8;
  s.added=Array(players).fill(false);
  R.finish(s,winner);
  const expected=s.hands.map((h,p)=>{
   if(p===winner)return allHand?-60:-30;
   const raw=s.opened[p]?h.reduce((a,c)=>a+pts(c),0):100;
   return allHand?raw*2:raw;
  });
  assert.deepEqual(s.history[0].delta,expected,
   'players='+players+' winner='+winner+' allHand='+allHand);
  assert.equal(s.phase,'roundEnd');
 }
});
test('Game08: 32 full real-bot five-round matches across 2..5 seats, scores and conservation', {timeout:300000},()=>{
 for(let seed=1;seed<=32;seed++){
  const rand=seeded(seed*982451653),players=2+(seed%4);
  const s=R.create({variant:'hand',players,rand});let steps=0;
  while(s.phase!=='over'&&steps++<12000){
   if(s.phase==='roundEnd'){assert.equal(s.history.length,s.round);R.next(s,rand);}
   else R.bot(s,rand);
   if(steps%97===0)conserved(s);
  }
  assert.ok(steps<12000,'Hand stalled at seed='+seed+' phase='+s.phase);
  assert.equal(s.phase,'over');assert.equal(s.history.length,5);
  const best=Math.min(...s.scores);
  assert.deepEqual(s.winners,s.scores.map((v,p)=>v===best?p:-1).filter(p=>p>=0));
  assert.equal(s.draw,s.winners.length===players);
  conserved(s);
 }
});
