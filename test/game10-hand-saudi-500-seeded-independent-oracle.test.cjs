'use strict';
/*
 * Game10: Jawaker Saudi Hand (solo, not Partner).
 * Source: https://blog.jawaker.com/hand-saudi-rules/
 * Independent score and dealing oracle across 500 seeded five-round matches.
 * Actual production engine is not allowed to supply the expected scores.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../src/engines/rummy.js');
const C=require('../src/engines/cards.js');
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const serial=s=>JSON.parse(JSON.stringify(s));
function cardPoints(card){
 if(card.joker)return 15;
 if(card.r===14)return 11;
 return card.r>=10?10:card.r;
}
function allCards(s){
 return [...s.hands.flat(),...s.stock,...s.discard,
  ...s.melds.flatMap(g=>g.cards),...s.pending.flatMap(g=>g.cards)];
}
function checkDeal(s,players){
 assert.equal(s.players,players);
 assert.equal(s.phase,'discardFirst');
 assert.equal(s.hands.length,players);
 assert.equal(s.hands.filter(h=>h.length===15).length,1);
 assert.equal(s.hands.filter(h=>h.length===14).length,players-1);
 assert.equal(s.hands[s.turn].length,15,'right-of-dealer must start with 15');
 assert.equal(s.stock.length,106-players*14-1);
 assert.deepEqual(s.opened,Array(players).fill(false));
 assert.equal(s.threshold,51);
 checkCards(s);
}
function checkCards(s){
 const cards=allCards(s);
 assert.equal(cards.length,106,'lost or duplicated card');
 assert.equal(new Set(cards.map(c=>c.id)).size,106,'duplicate physical card ID');
 assert.equal(cards.filter(c=>c.joker).length,2);
}
function checkHistory(s,oldScores,round){
 const h=s.history.at(-1);
 assert.equal(h.round,round);
 assert.equal(h.delta.length,s.players);
 assert.equal(h.scores.length,s.players);
 assert.deepEqual(s.scores,oldScores.map((score,index)=>score+h.delta[index]));
 assert.equal(h.winner===null||Number.isInteger(h.winner),true);
 if(h.winner===null){
  assert.deepEqual(h.delta,Array(s.players).fill(0),
    'no arbitrary scores when stock and discard exhaust');
  return false;
 }
 const p=h.winner,instant=s.openedTurn[p]===s.turnNumber&&!s.added[p];
 assert.equal(s.hands[p].length,0);
 const factor=instant?2:1;
 for(let i=0;i<s.players;i++){
  const expected=i===p?-30:s.opened[i]?
    s.hands[i].reduce((sum,c)=>sum+cardPoints(c),0):100;
  assert.equal(h.delta[i],expected*factor,
    'independent Jawaker per-seat score: '+i+', round '+round);
 }
 return true;
}
test('Game10: 500 full five-round seeded Hand matches with 2-5 players, independent scorer, physical-card conservation, reload parity', {timeout:450000},()=>{
 let matches=0,rounds=0,actions=0,reloads=0,endedByDiscard=0,unresolved=0,handDoubles=0;
 for(let players=2;players<=5;players++)for(let seed=1;seed<=125;seed++){
  const rand=seeded(1000009*seed+10007*players);
  let s=R.create({variant:'hand-saudi',players,rand});
  checkDeal(s,players);
  let steps=0,observedRounds=0,oldScores=[...s.scores];
  while(s.phase!=='over'&&steps++<22000){
   if(s.phase==='roundEnd'){
    R.next(s,rand);
    checkDeal(s,players);
    oldScores=[...s.scores];
    continue;
   }
   R.bot(s,rand);actions++;
   assert.ok(s.turn>=0&&s.turn<players);
   assert.equal(s.partner,false);
   assert.ok(s.scores.every(Number.isFinite));
   if(steps%103===0){
    checkCards(s);
    s=serial(s);
    assert.deepEqual(serial(s),s);
    reloads++;
   }
   if(s.history.length>observedRounds){
    const won=checkHistory(s,oldScores,observedRounds+1);
    if(won)endedByDiscard++;else unresolved++;
    const last=s.history.at(-1);
    if(last.winner!==null &&
       s.openedTurn[last.winner]===s.turnNumber&&!s.added[last.winner])handDoubles++;
    observedRounds=s.history.length;
    rounds++;
   }
  }
  assert.ok(steps<22000,'Hand match stalled seed='+seed+' players='+players);
  assert.equal(s.phase,'over');
  assert.equal(s.round,5);
  assert.equal(s.history.length,5);
  const min=Math.min(...s.scores);
  assert.deepEqual(s.winners,s.scores.flatMap((v,i)=>v===min?[i]:[]));
  assert.equal(s.draw,s.winners.length===players);
  checkCards(s);
  matches++;
 }
 assert.equal(matches,500);
 assert.equal(rounds,2500);
 assert.ok(actions>15000);
 assert.ok(reloads>0);
 assert.ok(endedByDiscard>0,'no real winner rounds');
 console.log(JSON.stringify({matches,rounds,actions,reloads,endedByDiscard,
  stockExhaustedRounds:unresolved,handDoubles},null,2));
});
test('Game10: published 106 cards, player counts 2..5 and exact first discard movement',()=>{
 for(let players=2;players<=5;players++){
  const s=R.create({variant:'hand-saudi',players,rand:seeded(players)});
  checkDeal(s,players);
  const player=s.turn,card=s.hands[player][0],stock=s.stock.length;
  R.discard(s,player,card.id);
  assert.equal(s.phase,'draw');
  assert.equal(s.turn,(player+1)%players);
  assert.equal(s.hands[player].length,14);
  assert.equal(s.discard.at(-1).id,card.id);
  assert.equal(s.stock.length,stock);
  checkCards(s);
 }
 for(const n of [0,1,6,-1,2.2,'3'])
  assert.throws(()=>R.create({variant:'hand-saudi',players:n}));
});
test('Game10: independent Jawaker -30/+100/A11/Joker15 and Hand-double golden score values',()=>{
 const cases=[
  {name:'standard',before:2,after:[-30,100,26,100]},
  {name:'hand finish',before:8,after:[-60,200,52,200]}
 ];
 for(const specimen of cases){
  const s=R.create({variant:'hand-saudi',players:4});
  s.hands=[[],[{id:'S2',r:2,s:'S'}],
    [{id:'A0',r:14,s:'D'},{id:'J0',joker:true,r:16,s:'R'}],[{id:'K0',r:13,s:'C'}]];
  s.opened=[true,false,true,false];
  s.openedTurn=[specimen.before,null,2,null];
  s.turnNumber=8;s.added=[false,false,false,false];s.round=5;
  R.finish(s,0);
  assert.deepEqual(s.history.at(-1).delta,specimen.after);
 }
});
test('Game10: initial 51, pure meld rules, joker substitution and discard pickup obligation',()=>{
 const s=R.create({variant:'hand-saudi',players:4});
 const k=id=>({...C.deck().find(c=>c.id===id),id:'0-'+id});
 const j={id:'RJ0',r:16,s:'R',joker:true};
 assert.equal(R.analyze(s,[k('H5'),k('H6'),k('H7')]).value,18);
 assert.equal(R.analyze(s,[k('D11'),k('H11'),k('S11')]).value,30);
 assert.equal(R.analyze(s,[k('S12'),k('S13'),k('S14')]).value,31);
 assert.equal(R.analyze(s,[k('H7'),k('H9'),j]).value,24);
 assert.equal(R.analyze(s,[k('H7'),k('H8'),k('D9')]),null);
 assert.equal(R.analyze(s,[k('H7'),k('H8')]),null);
 assert.equal(R.analyze(s,[k('S5'),k('H5'),k('S5')]),null);
 s.turn=0;s.phase='meld';s.hands[0]=[k('H5'),k('H6'),k('H7'),k('D11'),k('H11'),k('S11'),k('S2')];
 R.stage(s,0,s.hands[0].slice(0,3).map(c=>c.id));
 assert.throws(()=>R.commit(s,0),/٥١|51/,'sub-51 must not open');
 R.stage(s,0,s.hands[0].slice(0,3).map(c=>c.id));
 assert.throws(()=>R.commit(s,0),/٥١|51/,'sum 48 must not open');
});

test('Game10: Saudi rising opening threshold follows last committed entry +1, resets each round',()=>{
 const s=R.create({variant:'hand-saudi',players:4,rand:seeded(100)});
 const k=id=>({...C.deck().find(c=>c.id===id),id:'fixture-'+id});
 const extras=[k('D2'),k('H2'),k('S2'),k('C2')];
 const group1=[k('H10'),k('H11'),k('H12')]; // 30
 const group2=[k('D8'),k('D9'),k('D10')];  // 27 = 57
 s.turn=0;s.phase='meld';
 s.hands[0]=[...group1,...group2,extras[0]];
 R.stage(s,0,group1.map(c=>c.id));
 R.stage(s,0,group2.map(c=>c.id));
 R.commit(s,0);
 assert.equal(s.threshold,58,'next Saudi entry must exceed 57 by one point');
 s.turn=1;s.phase='meld';
 s.hands[1]=[k('C10'),k('C11'),k('C12'),k('S7')]; // only 30, threshold 58
 R.stage(s,1,s.hands[1].slice(0,3).map(c=>c.id));
 assert.throws(()=>R.commit(s,1),/58/,'second player must not open at 30');
 R.cancel(s,1);
 assert.equal(s.opened[1],false);
 const again=R.create({variant:'hand-saudi',players:4,rand:seeded(101)});
 assert.equal(again.threshold,51,'each five-round hand starts with 51');
});


test('Game10: bounded Saudi stock recycling cannot trap the game in an endless loop',()=>{
 const rand=seeded(105);
 const s=R.create({variant:'hand-saudi',players:2,rand});
 s.phase='draw';s.turn=0;
 s.discard.push(...s.stock.splice(0));
 s.stockRecycles=3;
 assert.ok(s.discard.length>1);
 checkCards(s);
 R.draw(s,0,'stock',rand);
 assert.equal(s.phase,'roundEnd');
 assert.equal(s.history.length,1);
 assert.equal(s.history[0].winner,null);
 assert.deepEqual(s.history[0].delta,[0,0]);
 checkCards(s);
 R.next(s,rand);
 assert.equal(s.stockRecycles,0);
 assert.equal(s.threshold,51);
 checkDeal(s,2);
});
