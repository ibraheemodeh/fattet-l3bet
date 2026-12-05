'use strict';
/* Game21 بنت السبيت - rules from https://blog.jawaker.com/bent-sabeet-rules/
   4 solo seats, 52 cards, alternate 3 passes, mandatory suit follow,
   revealed doubled Q spades/D10 (both => doubled hearts),
   minus when player takes no trick, 151 score and tie-break.
*/
const {test}=require('node:test'),assert=require('node:assert/strict');
const P=require('../src/engines/penalties.js'),C=require('../src/engines/cards.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const card=id=>C.deck().find(c=>c.id===id);
function dealCheck(s,round){
 assert.equal(s.variant,'bent');assert.equal(s.partner,false);
 assert.equal(s.round,round);assert.equal(s.phase,'exchange');
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 const cards=s.hands.flat();assert.equal(cards.length,52);
 assert.equal(new Set(cards.map(c=>c.id)).size,52);
 assert.ok(cards.every(c=>!c.joker));
}
function legalOracle(s){
 if(!s.trick.length)return s.hands[s.turn].map(c=>c.id);
 const suited=s.hands[s.turn].filter(c=>c.s===s.trick[0].card.s);
 return (suited.length?suited:s.hands[s.turn]).map(c=>c.id);
}
function penalty(s,card){
 if(card.id==='S12')return 13*(Object.hasOwn(s.doubles,'S12')?2:1);
 if(card.id==='D10')return 10*(Object.hasOwn(s.doubles,'D10')?2:1);
 if(card.s==='H')return Object.keys(s.doubles).length===2?2:1;
 return 0;
}
function trickOracle(s,oldDelta){
 const lead=s.trick[0].card.s;
 const winner=s.trick.filter(x=>x.card.s===lead)
  .reduce((b,x)=>!b||x.card.r>b.card.r?x:b,null).p;
 assert.equal(s.turn,winner,'original suit highest card takes Bent trick');
 const points=s.trick.reduce((n,x)=>n+penalty(s,x.card),0);
 const v=s.minus[winner]?2*points:points;
 const expected=[0,0,0,0];expected[winner]=v;
 assert.deepEqual(s.delta.map((x,p)=>x-oldDelta[p]),expected,
  'Bent Q, D10, hearts, announced Minus and double transfer');
 return v;
}
function finishOracle(s,scoreBefore,penalties,taken,historyIndex){
 assert.equal(s.history.length,historyIndex+1);
 const delta=penalties.map((n,p)=>taken[p]===0?(s.minus[p]?-20:-10):n);
 assert.deepEqual(s.history.at(-1).delta,delta);
 assert.deepEqual(s.scores,scoreBefore.map((n,p)=>n+delta[p]));
 const lowest=Math.min(...s.scores);
 const tied=s.scores.filter(n=>n===lowest).length>1;
 const over=Math.max(...s.scores)>=151&&!tied;
 assert.equal(s.phase,over?'over':'roundEnd');
 if(over){
  assert.deepEqual(s.winners,[0,1,2,3].filter(p=>s.scores[p]===lowest));
  assert.equal(s.draw,false);
 }
}
test('Game21: four individual seats, 52 cards, 13 per player, 151 threshold',()=>{
 const s=P.create({variant:'bent',rand:seeded(21)});
 dealCheck(s,1);
 assert.equal(s.partner,false);
});
test('Game21: follow suit is compulsory but unlike Leekha there is no forced Q/D10 telliykh',()=>{
 const s=P.create({variant:'bent',rand:seeded(42)});
 s.turn=0;s.phase='play';s.trick=[{p:3,card:card('C9')}];
 s.hands[0]=[card('S12'),card('D10'),card('H7')];
 assert.deepEqual([...P.legal(s,0)].sort(),['D10','H7','S12']);
 s.hands[0].push(card('C7'));
 assert.deepEqual(P.legal(s,0),['C7']);
});
test('Game21: official revealed doubles for Q/D10, hearts when both, and announced Minus 2x',()=>{
 const s=P.create({variant:'bent',rand:seeded(63)});
 s.phase='play';s.turn=0;s.trick=[];s.delta=[0,0,0,0];
 s.minus=[false,true,false,false];
 s.doubles={'S12':2,'D10':3};
 assert.equal(penalty(s,card('S12')),26);
 assert.equal(penalty(s,card('D10')),20);
 assert.equal(penalty(s,card('H7')),2);
 assert.equal(penalty(s,card('C7')),0);
 // Build one legal physical four-seat trick with all doubled cards.
 s.hands=[[card('C9')],[card('S12')],[card('D10')],[card('H7')]];
 P.play(s,0,'C9');P.play(s,1,'S12');P.play(s,2,'D10');P.play(s,3,'H7');
 assert.equal(s.phase,'collect');
 assert.equal(s.turn,0);
 assert.equal(s.delta[0],48); // 26 +20 +2, winner not Minus
 // Golden minus doubles exactly the same captured trick penalties if announced.
 const t=P.create({variant:'bent',rand:seeded(64)});
 Object.assign(t,{phase:'play',turn:0,trick:[],delta:[0,0,0,0],
  minus:[true,false,false,false],doubles:{S12:2,D10:3},
  hands:[[card('C9')],[card('S12')],[card('D10')],[card('H7')]]});
 P.play(t,0,'C9');P.play(t,1,'S12');P.play(t,2,'D10');P.play(t,3,'H7');
 assert.equal(t.delta[0],96); // declared Minus doubles caught Q + D10 + 1 heart.
});
test('Game21: 500 seeded full games, independent legal/doubles/Minus/no-trick/tie score oracle',{timeout:480000},()=>{
 let matches=0,rounds=0,tricks=0,actions=0,noTrick=0,reloads=0,negative=0;
 for(let seed=1;seed<=500;seed++){
  const rnd=seeded((seed*1000009+21)>>>0);
  let s=P.create({variant:'bent',rand:rnd});
  let hist=0,scoreBefore=[0,0,0,0],roundPoints=[0,0,0,0];
  let seen=new Set(),trickBase=[0,0,0,0];
  dealCheck(s,1);
  for(let step=0;step<19000&&s.phase!=='over';step++){
   actions++;
   if(s.phase==='roundEnd'){
    P.next(s,rnd);dealCheck(s,hist+1);
    scoreBefore=[...s.scores];roundPoints=[0,0,0,0];
    seen=new Set();trickBase=[0,0,0,0];continue;
   }
   if(s.phase==='play'){
    assert.deepEqual([...P.legal(s,s.turn)].sort(),[...legalOracle(s)].sort());
    if(!s.trick.length)trickBase=[...s.delta];
    P.bot(s);
    const picked=s.trick.at(-1)?.card;
    if(picked){assert.ok(!seen.has(picked.id));seen.add(picked.id);}
    if(s.phase==='collect'){
     roundPoints[s.turn]+=trickOracle(s,trickBase);
     tricks++;
    }
    continue;
   }
   if(s.phase==='collect'){
    const taken=[...s.taken],pre=s.history.length;
    P.collect(s);
    if(['roundEnd','over'].includes(s.phase)){
     assert.equal(seen.size,52,'all cards played');
     noTrick+=taken.filter(n=>n===0).length;
     finishOracle(s,scoreBefore,roundPoints,taken,pre);
     negative+=s.history.at(-1).delta.filter(x=>x<0).length;
     hist=s.history.length;rounds++;
    }
   }else P.bot(s);
   if(step%171===0){const snapshot=JSON.stringify(s);s=JSON.parse(snapshot);assert.equal(JSON.stringify(s),snapshot);reloads++;}
  }
  assert.equal(s.phase,'over','Bent Sabeet blocked seed '+seed);
  matches++;
 }
 assert.equal(matches,500);assert.ok(rounds>500);
 assert.ok(tricks>=rounds*13);assert.ok(noTrick>0);assert.ok(negative>0);assert.ok(reloads>0);
 console.log(JSON.stringify({game:21,matches,rounds,tricks,actions,noTrick,negative,reloads}));
});
