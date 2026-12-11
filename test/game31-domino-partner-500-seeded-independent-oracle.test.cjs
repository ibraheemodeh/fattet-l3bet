'use strict';
/* Game31 Jawaker Domino Partnership independent 4-seat full match oracle.
 * Official https://blog.jawaker.com/dominoes-partner-rules/
 * https://blog.jawaker.com/en/dominoes-partner-rules-en/
 * 28 tiles distributed 7×4 (no draw stock), first 6-6, alternate
 * seat partnership 0+2 / 1+3, mandatory passes, 100-point winner.
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const {Domino:D}=require('../src/engines/table.js');
const seeded=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const pip=t=>t.a+t.b;
const uniq=a=>[...new Set(a)];
function physical(s){
 assert.equal(s.kind,'domino');
 assert.equal(s.count,4);assert.equal(s.partner,true);
 assert.deepEqual(s.scores.length,2);assert.equal(s.target,100);
 const arr=[...s.hands.flat(),...s.stock,...s.chain];
 assert.equal(arr.length,28);assert.equal(uniq(arr.map(x=>x.id)).length,28);
 assert.ok(arr.every(t=>Number.isInteger(t.a)&&Number.isInteger(t.b)&&t.a>=0&&t.a<=6&&t.b>=0&&t.b<=6));
 assert.equal(s.stock.length,0,'official four-seat partner variant has no stock');
 for(let k=1;k<s.chain.length;k++)assert.equal(s.chain[k-1].b,s.chain[k].a);
 assert.ok(s.turn>=0&&s.turn<=3);
 assert.ok(['play','roundEnd','over'].includes(s.phase));
}
function legalOracle(s){
 if(s.phase!=='play')return [];
 const hand=s.hands[s.turn];
 if(!s.chain.length)return hand.filter(t=>!s.firstTile||t.id===s.firstTile).map(t=>t.id+':right').sort();
 const l=s.chain[0].a,r=s.chain.at(-1).b,arr=[];
 for(const t of hand){
  if(t.a===l||t.b===l)arr.push(t.id+':left');
  if(t.a===r||t.b===r)arr.push(t.id+':right');
 }
 return arr.sort();
}
function independentlyScore(s,previous,oldHistory){
 assert.equal(s.history.length,oldHistory+1);
 const rem=s.hands.map(h=>h.reduce((a,t)=>a+pip(t),0));
 const sums=[rem[0]+rem[2],rem[1]+rem[3]];
 const team=s.roundWinner===null?null:s.roundWinner%2;
 const delta=[0,0];
 if(team!==null)delta[team]=sums[1-team];
 assert.deepEqual(s.history.at(-1).delta,delta,'opponent remaining pips must be credited to winning team');
 assert.deepEqual(s.scores,previous.map((v,i)=>v+delta[i]));
 assert.deepEqual(s.history.at(-1).scores,s.scores);
 if(s.hands.every(h=>h.length>0)){
  assert.equal(team,sums[0]===sums[1]?null:sums[0]<sums[1]?0:1,'blocked round lower team pips');
 }else{
  assert.ok(s.roundWinner!==null);
  assert.equal(s.hands[s.roundWinner].length,0,'last tile winner must have empty hand');
 }
 if(s.phase==='over'){
  assert.ok(Math.max(...s.scores)>=100);
  assert.deepEqual(s.winners,s.scores[0]>s.scores[1]?[0,2]:[1,3]);
 }else assert.equal(s.phase,'roundEnd');
}
test('Game31: official 28 domino stones 7 per seat, no stock, 6-6 opens',()=>{
 for(let seed=1;seed<=80;seed++){
  const s=D.create({partner:true,rand:seeded(seed)});
  physical(s);
  assert.deepEqual(s.hands.map(h=>h.length),[7,7,7,7]);
  assert.equal(s.round,1);
  const six=s.hands.findIndex(h=>h.some(t=>t.id==='6-6'));
  assert.ok(six>=0);
  assert.equal(s.turn,six);
  assert.equal(s.firstTile,'6-6');
  assert.deepEqual(D.legal(s).map(x=>x.id),['6-6']);
 }
});
test('Game31: no stock and no matching tile forces pass to next seat',()=>{
 const s=D.create({partner:true,rand:seeded(31)});
 s.chain=[{id:'6-6',a:6,b:6}];
 s.hands[0]=[{id:'0-0',a:0,b:0}];
 s.turn=0;s.firstTile=null;s.stock=[];
 assert.deepEqual(D.legal(s),[]);
 D.draw(s,0);
 assert.equal(s.turn,1);
 assert.equal(s.passes,1);
 assert.equal(s.hands[0].length,1);
 assert.throws(()=>D.draw(s,0),/متاح/); // seat violation
});
test('Game31: blocked board gives the opposing pips to lower-pip team, not to all seats',()=>{
 const s=D.create({partner:true,rand:seeded(311)});
 s.chain=[{id:'6-6',a:6,b:6}];s.stock=[];s.firstTile=null;
 s.hands=[[{id:'0-0',a:0,b:0}],[{id:'1-1',a:1,b:1}],
          [{id:'2-2',a:2,b:2}],[{id:'3-3',a:3,b:3}]];
 s.turn=0;s.passes=0;s.scores=[11,21];
 for(let p=0;p<4;p++){assert.equal(s.turn,p);D.draw(s,p);}
 assert.equal(s.phase,'roundEnd');
 assert.equal(s.roundWinner%2,0);
 assert.deepEqual(s.history.at(-1).delta,[8,0]);
 assert.deepEqual(s.scores,[19,21]);
 const tie=D.create({partner:true,rand:seeded(312)});
 tie.chain=[{id:'6-6',a:6,b:6}];tie.stock=[];tie.firstTile=null;
 tie.hands=[[{id:'1-1',a:1,b:1}],[{id:'0-3',a:0,b:3}],
            [{id:'2-2',a:2,b:2}],[{id:'1-2',a:1,b:2}]];
 tie.turn=0;
 for(let p=0;p<4;p++)D.draw(tie,p);
 assert.equal(tie.roundWinner,null);
 assert.deepEqual(tie.history.at(-1).delta,[0,0]);
});
test('Game31: 500 complete 100-point four-seat partnership matches and independently checked passes/pips',{timeout:450000},()=>{
 let matches=0,rounds=0,actions=0,passes=0,blocked=0,restores=0,maxActions=0;
 for(let seed=1;seed<=500;seed++){
  const rand=seeded((seed*1000009+31)>>>0);
  let s=D.create({partner:true,rand}),steps=0,old=[...s.scores],last=0;
  for(;steps<16000&&s.phase!=='over';steps++){
   physical(s);
   if(s.phase==='roundEnd'){
    const lastWinner=s.roundWinner;
    D.next(s,rand);
    if(lastWinner!==null)assert.equal(s.turn,lastWinner,'the last round winning seat starts next');
    assert.deepEqual(s.hands.map(h=>h.length),[7,7,7,7]);
    assert.equal(s.round,s.history.length+1);
    old=[...s.scores];
    continue;
   }
   const options=D.legal(s).map(x=>x.id+':'+x.side).sort();
   assert.deepEqual(options,legalOracle(s),'legal end matching independent oracle');
   const player=s.turn,priorHand=s.hands[player].length,prevHistory=s.history.length;
   const oldPasses=s.passes;
   D.bot(s);
   actions++;
   if(!options.length){
    passes++;
    if(s.phase==='play'){
     assert.equal(s.turn,(player+1)%4);
     assert.equal(s.passes,oldPasses+1);
     assert.equal(s.hands[player].length,priorHand);
    }
   }else if(s.phase==='play'){
    assert.equal(s.hands[player].length,priorHand-1);
    assert.equal(s.turn,(player+1)%4);
    assert.equal(s.passes,0);
   }
   if(s.history.length>prevHistory){
    independentlyScore(s,old,last);
    rounds++;last++;
    if(s.hands.every(h=>h.length>0))blocked++;
    old=[...s.scores];
   }
   if(steps%117===0){
    const snapshot=JSON.stringify(s);
    s=JSON.parse(snapshot);
    assert.equal(JSON.stringify(s),snapshot);
    restores++;
   }
  }
  assert.equal(s.phase,'over','four-player game stalled seed '+seed);
  assert.ok(s.scores.some(x=>x>=100));
  assert.deepEqual(s.winners,s.scores[0]>s.scores[1]?[0,2]:[1,3]);
  matches++;maxActions=Math.max(maxActions,steps);
 }
 assert.equal(matches,500);
 assert.ok(rounds>=500&&passes>1000&&restores>=500);
 console.log(JSON.stringify({game:31,matches,rounds,actions,passes,blocked,restores,maxActions}));
});
