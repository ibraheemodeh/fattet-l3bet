'use strict';
// Jawaker Seven of Diamonds Arabic https://blog.jawaker.com/7diamonds-rules/
// Jawaker English https://blog.jawaker.com/en/7diamonds-rules-en/
const {test}=require('node:test'),assert=require('node:assert/strict');
const {Sevens}=require('../src/engines/table');
const random=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const value=c=>c.r===14?20:([11,12,13].includes(c.r)?10:0);
function check(s,seed){
 assert.equal(s.kind,'sevens');assert.ok([0,1,2,3].includes(s.dealer));
 assert.equal(s.hands.length,4);assert.equal(s.scores.length,2);
 const ids=s.hands.flat().map(c=>c.id);
 for(const [suit,span] of Object.entries(s.board)){
  assert.equal(span.lo,7);assert.ok(span.hi>=7&&span.hi<=14);
  for(let r=7;r<=span.hi;r++)ids.push(suit+r);
 }
 assert.equal(ids.length,32,'card loss seed '+seed);
 assert.equal(new Set(ids).size,32,'duplicate card seed '+seed);
 if(s.phase==='play'){
  const independent=s.hands[s.turn].filter(c=>s.opening?c.id==='D7':s.board[c.s]?c.r===s.board[c.s].hi+1:c.r===7).map(c=>c.id);
  assert.deepEqual(Sevens.legal(s),independent,'illegal available moves seed '+seed);
 }
}
test('Game43 dealer is randomly chosen initially, rightward order rotates between rounds',()=>{
 const counts=[0,0,0,0];
 for(let seed=1;seed<=240;seed++){
  const start=random(seed*379+43),wanted=Math.floor(start()*4);
  const s=Sevens.create({rand:random(seed*379+43)});
  assert.equal(s.dealer,wanted);assert.equal(s.turn,(wanted+1)%4);
  counts[s.dealer]++;s.phase='roundEnd';Sevens.next(s,random(seed*11));
  assert.equal(s.dealer,(wanted+1)%4);
 }
 assert.ok(counts.every(n=>n>40),'dealer must be random rather than fixed');
});
test('Game43 500 full seeded 500-point matches with independently calculated legal moves and scores',{timeout:600000},()=>{
 let games=0,turns=0,rounds=0,restores=0,bonuses=0,starts=[0,0,0,0];
 for(let seed=1;seed<=500;seed++){
  const rand=random((Math.imul(seed,1000009)+43)>>>0);
  let s=Sevens.create({rand}),count=0;starts[s.dealer]++;
  while(s.phase!=='over'&&count<35000){
   if(s.phase==='roundEnd'){
    const dealer=s.dealer,old=[...s.scores];
    Sevens.next(s,rand);
    assert.equal(s.dealer,(dealer+1)%4);assert.deepEqual(s.scores,old);
   }else{
    const p=s.turn,old=[...s.scores],prev=s.history.length;
    let final=null;
    if(s.phase==='play'&&s.hands[p].length===1){const opts=Sevens.legal(s,p);if(opts.length)final=s.hands[p].find(c=>c.id===opts[0]);}
    Sevens.bot(s);
    if(s.history.length>prev){
     rounds++;assert.ok(final,'round ended illegally');
     const team=p%2,opp=1-team;
     const raw=s.hands.filter((_,q)=>q%2===opp).flat().reduce((n,c)=>n+value(c),0);
     const bonus=final.r===7?200:0,delta=[0,0];delta[team]=(raw+bonus)*s.multiplier;
     assert.deepEqual(s.history.at(-1).delta,delta,'score seed '+seed);
     assert.deepEqual(s.scores,old.map((n,q)=>n+delta[q]));
     bonuses+=Number(bonus>0);
    }
   }
   count++;turns++;
   if(count%43===0){check(s,seed);const packed=JSON.stringify(s);s=JSON.parse(packed);assert.equal(JSON.stringify(s),packed);restores++;}
  }
  assert.equal(s.phase,'over','stalled seed '+seed);check(s,seed);
  const team=s.scores[0]>=500?0:1;assert.deepEqual(s.winners,[team,team+2]);games++;
 }
 assert.equal(games,500);assert.ok(turns>20000&&rounds>=500&&restores>500);
 assert.ok(starts.every(n=>n>75));
 console.log(JSON.stringify({game:43,games,turns,rounds,restores,bonuses,starts}));
});
test('Game43 official last-seven bonus, triple and illegal pass remain atomic',()=>{
 const card=(s,r)=>({id:s+r,s,r});
 const s=Sevens.create({rand:random(43)});
 Object.assign(s,{phase:'play',turn:0,opening:false,board:{D:{lo:7,hi:8}},
 hands:[[card('C',7)],[card('H',14),card('S',13)],[card('D',9)],[card('S',11)]],
 scores:[0,0],multiplier:3,history:[]});
 const before=JSON.stringify(s);
 assert.throws(()=>Sevens.pass(s,0));assert.equal(JSON.stringify(s),before);
 Sevens.play(s,0,'C7');
 assert.equal(s.history[0].points,40);assert.equal(s.history[0].bonus,200);
 assert.equal(s.scores[0],720);assert.equal(s.phase,'over');
});
