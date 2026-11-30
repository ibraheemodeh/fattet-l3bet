'use strict';
/* Game30 Jawaker two-player Domino source:
 * https://blog.jawaker.com/dominoes-rules/
 * https://blog.jawaker.com/en/dominoes-rules-en/
 * Independent 500 complete 100-point games with 28-tile conservation,
 * seven per seat and fourteen stock, compulsory draw, first highest double,
 * blocked-end pip accounting, connected chain, next-round leader and save.
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const {Domino:D}=require('../src/engines/table.js');
const seeded=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const pip=t=>t.a+t.b;
function physical(s){
 assert.equal(s.kind,'domino');assert.equal(s.count,2);assert.equal(s.partner,false);
 assert.equal(s.target,100);assert.equal(s.scores.length,2);
 const tiles=[...s.hands.flat(),...s.stock,...s.chain];
 assert.equal(tiles.length,28);assert.equal(new Set(tiles.map(x=>x.id)).size,28);
 assert.ok(tiles.every(t=>t.a>=0&&t.b<=6&&t.a<=6&&t.b>=0));
 for(let i=1;i<s.chain.length;i++)assert.equal(s.chain[i-1].b,s.chain[i].a,'connected 28-tile chain');
 assert.ok([0,1].includes(s.turn));assert.ok(s.scores.every(Number.isFinite));
}
function legalOracle(s){
 if(s.phase!=='play')return [];
 const p=s.turn;
 if(!s.chain.length)return s.hands[p].filter(t=>!s.firstTile||s.firstTile===t.id).map(t=>t.id+':right');
 const left=s.chain[0].a,right=s.chain.at(-1).b,ids=[];
 for(const t of s.hands[p]){
  if(t.a===left||t.b===left)ids.push(t.id+':left');
  if(t.a===right||t.b===right)ids.push(t.id+':right');
 }
 return ids;
}
function scoring(s,previous){
 const row=s.history.at(-1),winner=s.roundWinner;
 const expected=[0,0];
 if(winner!==null)expected[winner]=s.hands[1-winner].reduce((n,t)=>n+pip(t),0);
 assert.deepEqual(row.delta,expected,'independent two-seat Jawaker domino pip oracle');
 assert.deepEqual(s.scores,previous.map((n,p)=>n+expected[p]));
 assert.deepEqual(row.scores,s.scores);
 if(s.phase==='over'){
  assert.ok(Math.max(...s.scores)>=100);
  assert.deepEqual(s.winners,[s.scores[0]>s.scores[1]?0:1]);
 }
}
test('Game30: 28 double-six domino tiles, 7 per player, stock 14 and highest held first double',()=>{
 for(let seed=1;seed<=100;seed++){
  const s=D.create({partner:false,rand:seeded(seed*103+30)});
  physical(s);assert.deepEqual(s.hands.map(x=>x.length),[7,7]);assert.equal(s.stock.length,14);
  assert.equal(s.round,1);assert.equal(s.phase,'play');
  const doubles=s.hands.flatMap((h,p)=>h.filter(t=>t.a===t.b).map(t=>({p,n:t.a,id:t.id})));
  if(doubles.length){
   const greatest=doubles.sort((a,b)=>b.n-a.n)[0];
   assert.equal(s.turn,greatest.p);assert.equal(s.firstTile,greatest.id);
   assert.deepEqual(D.legal(s).map(x=>x.id),[greatest.id]);
  }
 }
});
test('Game30: cannot pass when matching tile exists; stock draw preserves player turn',()=>{
 const s=D.create({partner:false,rand:seeded(430)});
 s.phase='play';s.turn=0;s.chain=[{id:'4-4',a:4,b:4}];s.firstTile=null;
 s.hands[0]=[{id:'0-1',a:0,b:1}];s.stock=[{id:'2-3',a:2,b:3}];
 const oldTurn=s.turn;D.draw(s,0);
 assert.equal(s.turn,oldTurn);assert.equal(s.hands[0].length,2);assert.equal(s.stock.length,0);
 s.hands[0].push({id:'4-5',a:4,b:5});
 assert.throws(()=>D.draw(s,0),/لديك حجر متاح/);
});
test('Game30: 500 complete independent 100-point domino matches, all moves and rounds source checked',{timeout:450000},()=>{
 let games=0,rounds=0,moves=0,draws=0,blocked=0,restores=0,maxSteps=0;
 for(let seed=1;seed<=500;seed++){
  const rng=seeded((seed*1000009+30)>>>0);
  let s=D.create({partner:false,rand:rng}),step=0,previous=[...s.scores],oldHistory=0;
  for(;step<15000&&s.phase!=='over';step++){
   physical(s);
   if(s.phase==='roundEnd'){
    D.next(s,rng);
    assert.equal(s.round,s.history.length+1);
    assert.deepEqual(s.scores,previous);
    assert.equal(s.hands[0].length,7);assert.equal(s.hands[1].length,7);
    previous=[...s.scores];continue;
   }
   const ours=D.legal(s).map(x=>x.id+':'+x.side).sort();
   assert.deepEqual(ours,legalOracle(s).sort(),'independent DOMINO legal-side oracle');
   const handSize=s.hands[s.turn].length,stockSize=s.stock.length,p=s.turn;
   D.bot(s);moves++;
   if(s.history.length===oldHistory){
    if(!ours.length&&stockSize>0){
     assert.equal(s.turn,p);assert.equal(s.hands[p].length,handSize+1);
     assert.equal(s.stock.length,stockSize-1);draws++;
    }
   }else{
    assert.equal(s.history.length,oldHistory+1);
    rounds++;scoring(s,previous);previous=[...s.scores];oldHistory++;
    if(s.hands.every(h=>h.length>0))blocked++;
   }
   if(step%137===0){
    const txt=JSON.stringify(s);s=JSON.parse(txt);
    assert.equal(JSON.stringify(s),txt);restores++;
   }
  }
  assert.equal(s.phase,'over','Jawaker Domino blocked seed '+seed);
  assert.ok(s.history.length>0);
  assert.deepEqual(s.winners,[s.scores[0]>s.scores[1]?0:1]);
  games++;maxSteps=Math.max(maxSteps,step);
 }
 assert.equal(games,500);assert.ok(rounds>=500);assert.ok(restores>=500);
 console.log(JSON.stringify({game:30,games,rounds,moves,draws,blocked,restores,maxSteps}));
});
