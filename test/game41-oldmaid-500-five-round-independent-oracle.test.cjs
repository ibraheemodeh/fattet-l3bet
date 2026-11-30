'use strict';
/* Game41 El Shayeb published-rule oracle:
 * https://blog.jawaker.com/shayeb-rules/
 * https://blog.jawaker.com/en/el-shayeb-rules-en/
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Oldmaid}=require('../src/engines/table.js');
const {harness}=require('./harness.cjs');
const seeded=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const checkpoints=s=>{
 assert.equal(s.hands.length,4);
 assert.equal(s.scores.length,4);
 assert.ok(s.scores.every(Number.isInteger));
 assert.equal(s.hands.flat().length+s.discard.length,49,'all 49 cards must be accountable');
 const cards=[...s.hands.flat(),...s.discard],ids=cards.map(c=>c.id);
 assert.equal(new Set(ids).size,49,'no duplicate or lost cards');
 assert.ok(ids.includes('H13')&&!ids.includes('S13')&&!ids.includes('D13')&&!ids.includes('C13'));
 assert.equal(s.discard.length%2,0,'pairs only');
 const counts=new Map();
 for(const c of s.discard)counts.set(c.r,(counts.get(c.r)||0)+1);
 assert.ok([...counts.values()].every(n=>n%2===0),'rank-only paired discard');
 assert.ok(Number.isInteger(s.turn)&&s.turn>=0&&s.turn<4);
 if(s.phase==='play'){
  const expected=previous(s,s.turn);
  assert.equal(s.source,expected,'must draw from preceding live player, not next player');
 }
};
const previous=(s,p)=>{
 let source=(p+3)%4;
 while(!s.hands[source].length)source=(source+3)%4;
 return source;
};
function run(seed,stepsLimit=25000){
 const rng=seeded(seed),s=Oldmaid.create({rand:rng}),history=[];
 assert.equal(s.round,1);
 assert.equal(s.startTurn,(s.dealer+1)%4);
 assert.equal(s.turn,s.startTurn);
 assert.deepEqual(s.hands.map(x=>x.length),Array.from({length:4},(_,p)=>p===s.startTurn?13:12));
 const countFinish=()=>s.history.length;
 let actions=0,draws=0,discards=0,passes=0,reloads=0,rounds=1;
 for(;s.phase!=='over'&&actions<stepsLimit;actions++){
  if(actions%13===0)checkpoints(s);
  if(s.phase==='roundEnd'){
   assert.equal(s.history.length,rounds);
   const oldDealer=s.dealer;Oldmaid.next(s,rng);
   assert.equal(s.dealer,(oldDealer+1)%4);
   assert.equal(s.startTurn,(s.dealer+1)%4);
   assert.equal(s.turn,s.startTurn);
   assert.deepEqual(s.hands.map(x=>x.length),Array.from({length:4},(_,p)=>p===s.startTurn?13:12));
   rounds++;
  }else{
   const phase=s.phase;
   if(phase==='play')draws++;
   else if(phase==='old-initial'||phase==='old-discard')discards++;
   Oldmaid.bot(s,rng);
  }
  checkpoints(s);
  if(actions%41===0){const snap=JSON.stringify(s);Object.assign(s,JSON.parse(snap));assert.equal(JSON.stringify(s),snap);reloads++;}
 }
 assert.equal(s.phase,'over','5-round game must terminate seed '+seed);
 assert.equal(s.round,5);assert.equal(s.history.length,5);
 assert.equal(s.hands.flat().length,1);assert.equal(s.hands.flat()[0].id,'H13');
 assert.equal(s.discard.length,48);
 assert.ok(s.winners.length>=1);
 let scores=[0,0,0,0];
 for(let i=0;i<s.history.length;i++){
  const row=s.history[i],points=[300,150,75,25];
  assert.equal(row.round,i+1);
  assert.equal(new Set(row.order).size,4);
  assert.deepEqual([...row.order].sort(),[0,1,2,3]);
  assert.equal(row.order[3],row.order.find(p=>row.delta[p]===25));
  const oracle=Array(4).fill(0);
  row.order.forEach((p,j)=>oracle[p]=points[j]);
  assert.deepEqual(row.delta,oracle,'independent rank-scoring oracle');
  scores=scores.map((n,p)=>n+oracle[p]);
  assert.deepEqual(row.scores,scores,'5-round cumulative oracle');
  history.push([...row.order]);
 }
 assert.deepEqual(s.scores,scores);
 const top=Math.max(...scores);
 assert.deepEqual(s.winners,scores.map((value,i)=>value===top?i:-1).filter(i=>i>=0));
 return {actions,draws,discards,reloads,rounds,history,scores,winners:s.winners};
}
test('Game41: 49-card exact official deck; 13 on dealer right, 12 each; initial offering rotates with dealer',()=>{
 const seats=new Set();
 for(let seed=1;seed<=100;seed++){
  const rand=seeded(seed*1129+41),s=Oldmaid.create({rand});
  checkpoints(s);seats.add(s.startTurn);
  const first=s.startTurn;
  Oldmaid.bot(s,rand);
  assert.equal(s.turn,(first+1)%4);
  // complete first 4 optional initial discards, ensuring contest starts with dealer-right
  while(s.phase==='old-initial')Oldmaid.bot(s,rand);
  if(s.phase==='play')assert.equal(s.turn,s.startTurn);
  if(s.phase==='play')assert.equal(s.source,previous(s,s.turn));
 }
 const s=Oldmaid.create({rand:seeded(411)});
 s.phase='roundEnd';s.round=1;s.history=[{round:1,order:[0,1,2,3],delta:[300,150,75,25],scores:[300,150,75,25]}];
 const before=s.dealer;
 Oldmaid.next(s,seeded(412));
 assert.equal(s.dealer,(before+1)%4);
 assert.equal(s.startTurn,(s.dealer+1)%4);
 assert.equal(s.turn,s.startTurn);
});
test('Game41: drawing uses immediate predecessor in turn direction and skips emptied players',()=>{
 const s=Oldmaid.create({rand:seeded(413)});
 while(s.phase==='old-initial')Oldmaid.bot(s,seeded(414));
 if(s.phase!=='play')throw Error('fixture unexpectedly over');
 for(let seat=0;seat<4;seat++){
  s.turn=seat;
  // artificially set each seat with some cards, test previous step without relying on random deal
  s.hands=[0,1,2,3].map(i=>[{id:'H'+(i+2),s:'H',r:i+2}]);
  s.hands[seat].push({id:'C9',s:'C',r:9});
  s.phase='old-discard';
  Oldmaid.discard(s,seat,[]);
  if(s.phase==='play')assert.equal(s.source,previous(s,s.turn));
 }
});
test('Game41: same rank different suits is a legal pair; nonmatching pair and odd count are rejected atomically',()=>{
 const s=Oldmaid.create({rand:seeded(415)});
 const p=s.turn;s.hands[p]=[
  {id:'H4',s:'H',r:4},{id:'S4',s:'S',r:4},
  {id:'D7',s:'D',r:7},{id:'C8',s:'C',r:8}];
 const before=JSON.stringify(s);
 assert.throws(()=>Oldmaid.discard(s,p,['H4']),/اختيار الأزواج/);
 assert.equal(JSON.stringify(s),before);
 assert.throws(()=>Oldmaid.discard(s,p,['H4','D7']),/أوراقًا متطابقة/);
 assert.equal(JSON.stringify(s),before);
 assert.throws(()=>Oldmaid.discard(s,p,['H4','H4']),/اختيار الأزواج/);
 assert.equal(JSON.stringify(s),before);
 Oldmaid.discard(s,p,['H4','S4']);
 assert.equal(s.discard.length,2);
 assert.deepEqual(s.discard.map(c=>c.id),['H4','S4']);
});
test('Game41: player may pass with pairs in hand at initial and after drawing',()=>{
 const s=Oldmaid.create({rand:seeded(416)}),p=s.turn;
 s.hands[p]=[{id:'H4',s:'H',r:4},{id:'S4',s:'S',r:4},{id:'H13',s:'H',r:13}];
 Oldmaid.discard(s,p,[]);
 assert.equal(s.hands[p].length,3);
 assert.equal(s.discard.length,0);
 const another=Oldmaid.create({rand:seeded(417)});
 while(another.phase==='old-initial')Oldmaid.bot(another,seeded(418));
 if(another.phase==='play'){
  const turn=another.turn;
  const from=another.source;
  assert.ok(another.hands[from].length>0);
  Oldmaid.draw(another,turn,0);
  assert.equal(another.phase,'old-discard');
  Oldmaid.discard(another,turn,[]);
  assert.ok(['play','roundEnd'].includes(another.phase));
 }
});
test('Game41: opponent cards are not shown face up in original local HTML UI',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="oldmaid"]');
 assert.equal(h.state().kind,'oldmaid');
 const s=h.state();
 assert.equal(s.hands.flat().length,49);
 const visible=h.document.querySelector('.felt-table')?.textContent||'';
 // Hidden opponents have count/card-back only, not card IDs or suit icons from their actual hands.
 const allOppIds=s.hands.slice(1).flat().map(c=>c.id);
 assert.ok(!allOppIds.some(id=>visible.includes(id)),'opponent card IDs must remain private');
});
test('Game41: 500 full seeded five-round matches, deck conservation, prior-player draw and independent scoring',{timeout:450000},()=>{
 let games=0,actions=0,draws=0,discards=0,reloads=0,max=0;
 for(let seed=1;seed<=500;seed++){
  const result=run((seed*1000009+41)>>>0);
  games++;actions+=result.actions;draws+=result.draws;discards+=result.discards;reloads+=result.reloads;
  max=Math.max(max,result.actions);
  if(seed<=3)assert.deepEqual(result,run((seed*1000009+41)>>>0),'seed replay mismatch');
 }
 assert.equal(games,500);assert.ok(actions>50000&&reloads>500);
 console.log(JSON.stringify({game:41,games,rounds:games*5,actions,draws,discards,reloads,max}));
});
