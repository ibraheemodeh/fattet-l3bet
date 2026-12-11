'use strict';
/* Game20 Leekha official Jawaker rules:
   https://blog.jawaker.com/leekha-rules/
   https://blog.jawaker.com/en/leekha-rules-en/
   4 partner seats; 3-card pass alternates, mandatory telliykh (Q spade or
   diamond ten), 13 hearts, -13 Q spade, -10 ten diamonds and -1 each heart,
   individual 101 loss and opposite team win.
*/
const {test}=require('node:test'),assert=require('node:assert/strict');
const P=require('../src/engines/penalties.js'),C=require('../src/engines/cards.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const card=id=>C.deck().find(c=>c.id===id);
const score=c=>c.id==='S12'?13:c.id==='D10'?10:c.s==='H'?1:0;
function dealCheck(s,round){
 assert.equal(s.variant,'leekha');assert.equal(s.partner,true);
 assert.equal(s.round,round);assert.equal(s.phase,'exchange');
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 const ids=s.hands.flat().map(c=>c.id);
 assert.equal(ids.length,52);assert.equal(new Set(ids).size,52);
 assert.ok(!s.hands.flat().some(c=>c.joker));
}
function oracleLegal(s){
 if(!s.trick.length)return s.hands[s.turn].map(c=>c.id);
 const h=s.hands[s.turn],lead=s.trick[0].card.s;
 const suited=h.filter(c=>c.s===lead);
 if(suited.length)return suited.map(c=>c.id);
 const must=h.filter(c=>c.id==='S12'||c.id==='D10');
 return (must.length?must:h).map(c=>c.id);
}
function oracleTrick(s,before){
 const lead=s.trick[0].card.s;
 const champ=s.trick.filter(x=>x.card.s===lead)
   .reduce((b,x)=>!b||x.card.r>b.card.r?x:b,null).p;
 assert.equal(s.turn,champ);
 const penalty=s.trick.reduce((n,x)=>n+score(x.card),0);
 const expected=[0,0,0,0];expected[champ]=penalty;
 assert.deepEqual(s.delta.map((n,p)=>n-before[p]),expected);
 return penalty;
}
function finishOracle(s,prev){
 assert.equal(s.history.length,prev+1);
 const h=s.history.at(-1);assert.equal(h.round,prev+1);
 assert.equal(h.delta.reduce((n,v)=>n+v,0),36,'Leekha: 13 heart + Q spade 13 + D10 10');
 assert.deepEqual(h.scores,s.scores);
 for(let p=0;p<4;p++)
  assert.equal(s.scores[p],s.history.reduce((n,v)=>n+v.delta[p],0));
 const reached=s.scores.some(x=>x>=101);
 assert.equal(s.phase,reached?'over':'roundEnd');
 if(reached){
  const triggered=[0,1].filter(t=>s.scores[t]>=101||s.scores[t+2]>=101);
  let expected;
  if(triggered.length===1){const t=1-triggered[0];expected=[t,t+2];}
  else {
   const teams=[s.scores[0]+s.scores[2],s.scores[1]+s.scores[3]];
   const min=Math.min(...teams);
   expected=[0,1,2,3].filter(p=>teams[p%2]===min);
  }
  assert.deepEqual(s.winners,expected);
  assert.equal(s.draw,expected.length===4);
 }
}
test('Game20 Leekha: mandatory telliykh exactly Q spade or diamond 10 if void in led suit',()=>{
 const s=P.create({variant:'leekha',rand:seeded(40)});
 s.phase='play';s.turn=0;s.trick=[{p:3,card:card('C9')}];
 s.hands[0]=['S12','D10','H7'].map(card);
 assert.deepEqual([...P.legal(s,0)].sort(),['D10','S12']);
 const before=JSON.stringify(s);
 assert.throws(()=>P.play(s,0,'H7'),/الليخة/);
 assert.equal(JSON.stringify(s),before);
 s.hands[0].push(card('C7'));
 assert.deepEqual(P.legal(s,0),['C7'],'following suit overrides telliykh');
});
test('Game20 Leekha: official penalty 36 per hand, no double or minus mode',()=>{
 const s=P.create({variant:'leekha',rand:seeded(20)});
 dealCheck(s,1);
 assert.equal(C.deck().reduce((n,c)=>n+score(c),0),36);
 assert.equal(s.partner,true);
 assert.ok(!s.doubles||Object.keys(s.doubles).length===0);
});
test('Game20 Leekha: 500 complete seeded matches, independent legal/trick/scoring and JSON restore',{timeout:480000},()=>{
 let matches=0,rounds=0,tricks=0,actions=0,telliykh=0,reloads=0;
 for(let seed=1;seed<=500;seed++){
  const rand=seeded((seed*1000009+20)>>>0);
  let s=P.create({variant:'leekha',rand}),lastHist=0,seen=new Set(),prevDelta=[0,0,0,0];
  dealCheck(s,1);
  for(let step=0;step<16000&&s.phase!=='over';step++){
   actions++;
   if(s.phase==='roundEnd'){
    P.next(s,rand);dealCheck(s,lastHist+1);
    seen=new Set();prevDelta=[0,0,0,0];continue;
   }
   if(s.phase==='play'){
    const l=oracleLegal(s);
    assert.deepEqual([...P.legal(s,s.turn)].sort(),[...l].sort());
    const first=s.trick.length===0;
    if(first)prevDelta=[...s.delta];
    const player=s.turn,voidSuit=!!s.trick.length&&!s.hands[player].some(c=>c.s===s.trick[0].card.s);
    if(voidSuit&&s.hands[player].some(c=>['S12','D10'].includes(c.id)))telliykh++;
    P.bot(s);
    const played=s.trick.at(-1)?.card;
    if(played){
     assert.ok(!seen.has(played.id),'replayed physical card');
     seen.add(played.id);
    }
    if(s.phase==='collect'){oracleTrick(s,prevDelta);tricks++;}
    continue;
   }
   if(s.phase==='collect'){
    const prior=s.history.length;
    P.collect(s);
    if(s.phase==='roundEnd'||s.phase==='over'){
     assert.equal(seen.size,52);
     finishOracle(s,prior);
     lastHist=s.history.length;rounds++;
    }
   }else P.bot(s);
   if(step%173===0){const text=JSON.stringify(s);s=JSON.parse(text);assert.equal(JSON.stringify(s),text);reloads++;}
  }
  assert.equal(s.phase,'over','Leekha stalled seed='+seed);
  matches++;
 }
 assert.equal(matches,500);assert.ok(rounds>=500);assert.ok(tricks>=rounds*13);
 assert.ok(telliykh>0&&reloads>0);
 console.log(JSON.stringify({game:20,matches,rounds,tricks,actions,telliykh,reloads}));
});
