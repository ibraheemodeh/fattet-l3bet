'use strict';
/*
 * Game 11 — Saudi Hand Partner, local offline acceptance candidate.
 * Independent round-score oracle; no results are accepted until CI executes.
 * Rules: https://blog.jawaker.com/hand-saudi-partner-rules/ and https://blog.jawaker.com/hand-saudi-rules/
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../src/engines/rummy.js');
const C=require('../src/engines/cards.js');
const seeded=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const points=c=>c.joker?15:c.r===14?11:Math.min(10,c.r);
function allCards(s){return [...s.hands.flat(),...s.stock,...s.discard,...s.melds.flatMap(g=>g.cards),...s.pending.flatMap(g=>g.cards)];}
function checkCards(s){
 const cards=allCards(s);
 assert.equal(cards.length,106,'physical-card conservation');
 assert.equal(new Set(cards.map(c=>c.id)).size,106,'unique physical card ids');
 assert.equal(cards.filter(c=>c.joker).length,2,'two jokers');
}
function teamScores(s){return [s.scores[0]+s.scores[2],s.scores[1]+s.scores[3]];}
function checkRound(s,previous,round){
 const h=s.history.at(-1);
 assert.equal(h.round,round);
 assert.deepEqual(s.scores,previous.map((v,i)=>v+h.delta[i]));
 if(h.winner===null){
  assert.deepEqual(h.delta,[0,0,0,0],'unresolved local fallback must not award points');
  return;
 }
 const p=h.winner;
 assert.equal(s.hands[p].length,0);
 const factor=s.openedTurn[p]===s.turnNumber&&!s.added[p]?2:1;
 const expected=s.hands.map((hand,i)=>i===p?-30:i%2===p%2?0:s.opened[i]?hand.reduce((n,c)=>n+points(c),0):100).map(v=>v*factor);
 assert.deepEqual(h.delta,expected,'independent partner scoring');
}
test('Game11: 500 seeded five-round Saudi Partner matches, independent scores, save-reload and physical cards', {timeout:450000},()=>{
 let matches=0,rounds=0,actions=0,reloads=0,wonRounds=0,unresolved=0;
 for(let seed=1;seed<=500;seed++){
  const rand=seeded(seed*1000009+11);
  let s=R.create({variant:'hand-saudi-partner',rand});
  assert.equal(s.players,4);
  assert.equal(s.partner,true);
  let before=[...s.scores],observed=0,steps=0;
  while(s.phase!=='over'&&steps++<22000){
   if(s.phase==='roundEnd'){
    R.next(s,rand);
    assert.equal(s.threshold,51);
    before=[...s.scores];
    continue;
   }
   R.bot(s,rand);actions++;
   if(steps%103===0){
    checkCards(s);
    s=JSON.parse(JSON.stringify(s));
    reloads++;
   }
   if(s.history.length>observed){
    checkRound(s,before,observed+1);
    if(s.history.at(-1).winner===null)unresolved++;else wonRounds++;
    observed=s.history.length;rounds++;
   }
  }
  assert.ok(steps<22000,'stalled at seed '+seed);
  assert.equal(s.phase,'over');
  assert.equal(s.history.length,5);
  const scores=teamScores(s),min=Math.min(...scores);
  assert.deepEqual(s.winners,[0,1,2,3].filter(i=>scores[i%2]===min));
  assert.equal(s.draw,scores[0]===scores[1]);
  checkCards(s);
  matches++;
 }
 assert.equal(matches,500);
 assert.equal(rounds,2500);
 assert.ok(actions>15000);
 assert.ok(reloads>0);
 assert.ok(wonRounds>0);
 console.log(JSON.stringify({game:11,matches,rounds,actions,reloads,wonRounds,unresolved}));
});
test('Game11: partners occupy opposite seats, 106-card first deal and four mandatory players',()=>{
 const s=R.create({variant:'hand-saudi-partner',rand:seeded(11)});
 assert.equal(s.players,4);
 assert.equal(s.partner,true);
 assert.deepEqual(s.hands.map(h=>h.length),[15,14,14,14]);
 assert.equal(s.stock.length,49);
 assert.equal(s.threshold,51);
 checkCards(s);
});
test('Game11: partner scoring independent golden example, including doubled hand',()=>{
 for(const [opening,expected] of [[2,[-30,100,0,26]],[8,[-60,200,0,52]]]){
  const s=R.create({variant:'hand-saudi-partner',rand:seeded(22)});
  s.hands=[[],[{id:'S2',r:2,s:'S'}],[{id:'H9',r:9,s:'H'}],[{id:'A0',r:14,s:'D'},{id:'J0',joker:true,r:16,s:'R'}]];
  s.opened=[true,false,false,true];
  s.openedTurn=[opening,null,null,2];
  s.turnNumber=8;s.added=[false,false,false,false];s.round=5;
  R.finish(s,0);
  assert.deepEqual(s.history.at(-1).delta,expected);
  assert.deepEqual(teamScores(s),[expected[0]+expected[2],expected[1]+expected[3]]);
 }
});
test('Game11: published Jawaker first-team opening 51, opposing team highest first-team opening +1',()=>{
 const s=R.create({variant:'hand-saudi-partner',rand:seeded(33)});
 const take=(id,tag)=>({...C.deck().find(c=>c.id===id),id:tag+'-'+id});
 const group=(cards,tag)=>cards.map(id=>take(id,tag));
 // Seat 0 opens with 30+27=57; teammate at 2 must still be allowed to open at 51.
 const first=group(['H10','H11','H12'],'a'),second=group(['D8','D9','D10'],'a');
 s.turn=0;s.phase='meld';s.hands[0]=[...first,...second,take('C2','a')];
 R.stage(s,0,first.map(c=>c.id));R.stage(s,0,second.map(c=>c.id));R.commit(s,0);
 assert.equal(s.saudiFirstTeam,0);
 assert.equal(s.saudiFirstTeamBest,57);
 assert.equal(R.thresholdFor(s,0),51);
 assert.equal(R.thresholdFor(s,2),51);
 assert.equal(R.thresholdFor(s,1),58);
 assert.equal(R.thresholdFor(s,3),58);
 assert.equal(s.opened[2],false,'teammate must individually open before laying down');
 const teammateA=group(['S10','S11','S12'],'b'),teammateB=group(['C6','C7','C8'],'b');
 s.turn=2;s.phase='meld';s.hands[2]=[...teammateA,...teammateB,take('D3','b')];
 R.stage(s,2,teammateA.map(c=>c.id));R.stage(s,2,teammateB.map(c=>c.id));
 assert.ok(R.choices(s,2).some(x=>x.id==='commit'),'first-team teammate may open at 51');
 R.commit(s,2);
 assert.equal(s.opened[2],true);
 assert.equal(s.saudiFirstTeamBest,57,'51 must not replace larger 57');
 // The opposing team cannot open at 57; 59 is valid.
 const rivalA=group(['H10','H11','H12'],'c'),rivalLow=group(['C8','C9','C10'],'c');
 s.turn=1;s.phase='meld';s.hands[1]=[...rivalA,...rivalLow,take('D4','c')];
 R.stage(s,1,rivalA.map(c=>c.id));R.stage(s,1,rivalLow.map(c=>c.id));
 assert.ok(!R.choices(s,1).some(x=>x.id==='commit'),'57 < 58');
 assert.throws(()=>R.commit(s,1),/58/);
 R.cancel(s,1);
 const rivalHigh=group(['C9','C10','C11'],'d'); // 29 => 30+29 = 59
 s.hands[1]=[...rivalA,...rivalHigh,take('D4','c')];
 R.stage(s,1,rivalA.map(c=>c.id));R.stage(s,1,rivalHigh.map(c=>c.id));
 R.commit(s,1);
 assert.equal(s.opened[1],true);
 assert.equal(R.thresholdFor(s,3),58,'second team threshold must not follow its own opener');
 assert.equal(s.threshold,51,'global solo threshold is not used by partner mode');
});
test('Game11: best first-team opening is used, tracked and reset at next round',()=>{
 const s=R.create({variant:'hand-saudi-partner',rand:seeded(34)});
 const take=(id,tag)=>({...C.deck().find(c=>c.id===id),id:tag+'-'+id});
 const g=(ids,tag)=>ids.map(id=>take(id,tag));
 const a=g(['S10','S11','S12'],'a'),b=g(['D9','D10','D11'],'a'); // 30+29=59
 s.turn=3;s.phase='meld';s.hands[3]=[...a,...b,take('H2','a')];
 R.stage(s,3,a.map(c=>c.id));R.stage(s,3,b.map(c=>c.id));R.commit(s,3);
 assert.equal(s.saudiFirstTeam,1);
 assert.equal(s.saudiFirstTeamBest,59);
 assert.equal(R.thresholdFor(s,0),60);
 assert.equal(R.thresholdFor(s,1),51,'same first team stays at 51');
 assert.equal(R.thresholdFor(s,2),60);
 s.phase='roundEnd';
 R.next(s,seeded(35));
 assert.equal(s.saudiFirstTeam,null);
 assert.equal(s.saudiFirstTeamBest,0);
 assert.equal(R.thresholdFor(s,0),51);
 assert.equal(R.thresholdFor(s,1),51);
 assert.equal(s.threshold,51);
 checkCards(s);
});
test('Game11: stock-recycling safety fallback ends a blocked round without inventing team points',()=>{
 const rand=seeded(44);
 const s=R.create({variant:'hand-saudi-partner',rand});
 s.phase='draw';s.turn=0;
 s.discard.push(...s.stock.splice(0));
 s.stockRecycles=3;
 checkCards(s);
 R.draw(s,0,'stock',rand);
 assert.equal(s.phase,'roundEnd');
 assert.deepEqual(s.history.at(-1).delta,[0,0,0,0]);
 checkCards(s);
 R.next(s,rand);
 assert.equal(s.stockRecycles,0);
 assert.equal(s.threshold,51);
 checkCards(s);
});
