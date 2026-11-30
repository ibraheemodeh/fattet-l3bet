'use strict';
/* Game24 Estimation (إستميشن) independent published-Jawaker rules oracle.
 * https://blog.jawaker.com/estimation-rules/
 * https://blog.jawaker.com/en/estimation-rules-en/
 * 4 solo players, 52 unique cards, 13 tricks ×18 rounds, Dash Call,
 * legal estimate/anti-13, risk, With, carry doubling, 13+5 trump modes.
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const A=require('../src/engines/auction.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const fixed=[null,...Array(12).fill(null),'N','S','H','D','C'];
const sort=x=>[...x].sort();
function dealOracle(s,round){
 assert.equal(s.kind,'auction');assert.equal(s.variant,'estimation');
 assert.equal(s.count,4);assert.equal(s.partner,false);
 assert.equal(s.round,round);assert.equal(s.phase,'dash');
 assert.equal(s.fixed,round<=13?null:fixed[round-1]);
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 const ids=s.hands.flat().map(c=>c.id);
 assert.equal(new Set(ids).size,52);assert.equal(ids.length,52);
 assert.equal(s.taken.reduce((a,b)=>a+b,0),0);
 assert.deepEqual(s.bids,[null,null,null,null]);
}
function legalOracle(s,p){
 if(!s.trick.length)return s.hands[p].map(c=>c.id);
 const lead=s.trick[0].card.s;
 const same=s.hands[p].filter(c=>c.s===lead);
 return (same.length?same:s.hands[p]).map(c=>c.id);
}
function trickWinner(s){
 let best=s.trick[0];const lead=best.card.s;
 const power=c=>c.s===s.trump?100+c.r:c.s===lead?c.r:0;
 for(const x of s.trick)if(power(x.card)>power(best.card))best=x;
 return best.p;
}
function endOracle(prev,after,round,oldScore,oldCarry){
 assert.equal(after.history.length,round);
 const w=prev.bids.map((n,p)=>n===prev.taken[p]),successes=w.filter(Boolean).length;
 const expected=[0,0,0,0];
 const over=prev.bids.reduce((a,b)=>a+b,0)>13;
 if(successes>0)for(let p=0;p<4;p++){
  const bonus=(p===prev.bidder||prev.bids[p]===prev.bid?10:0)
    +prev.risk[p]*10+(prev.dash[p]?(over?25:33):0);
  expected[p]=(w[p]?10+prev.bids[p]+bonus+(successes===1?10:0):
       -Math.abs(prev.bids[p]-prev.taken[p])-bonus-(successes===3?10:0))*oldCarry;
 }
 assert.deepEqual(after.history.at(-1).delta,expected,'Independent 4-player Estimation score oracle');
 assert.deepEqual(after.scores,oldScore.map((n,p)=>n+expected[p]));
 assert.equal(after.carry,successes>0?1:oldCarry*2);
 assert.equal(after.phase,round===18?'over':'roundEnd');
 if(round===18){
  const max=Math.max(...after.scores);
  const winners=after.scores.map((x,p)=>x===max?p:-1).filter(x=>x>=0);
  assert.deepEqual(after.winners,winners);
  assert.equal(after.draw,winners.length===4);
 }
}
test('Game24: 13 open-trump rounds plus final five N-S-H-D-C and exactly 18 rounds',()=>{
 const s=A.create({variant:'estimation',rand:seeded(24)});
 dealOracle(s,1);
 for(let r=2;r<=18;r++){
  s.phase='roundEnd';A.next(s,seeded(r));
  dealOracle(s,r);
 }
});
test('Game24: maximum two Dash Call declarations and Dash estimates, no sum-of-bids 13',()=>{
 const s=A.create({variant:'estimation',rand:seeded(11)});
 A.act(s,s.turn,'dash:yes');A.act(s,s.turn,'dash:yes');
 assert.ok(!A.choices(s).some(o=>o.id==='dash:yes'));
 A.act(s,s.turn,'dash:no');A.act(s,s.turn,'dash:no');
 assert.equal(s.phase,'auction');
 s.turn=0;s.bidder=0;s.bid=7;s.trump='H';s.bids=[7,0,0,null];s.phase='estimate';
 s.turn=3;
 assert.ok(!A.choices(s).some(x=>x.id==='estimate:0:0'),'two existing Dash bids forbid another');
 assert.ok(!A.choices(s).some(x=>x.id==='estimate:0:1'),'zero estimate forbidden');
 assert.ok(A.choices(s).some(x=>x.id==='estimate:1:0'));
});
test('Game24: solo winner scoring includes With/Call, sole winner/loser, Dash Call, Risk, cancelled saaydeh',()=>{
 const cases=[
  {bids:[4,3,3,2],taken:[4,3,3,3],bid:4,bidder:0,dash:[false,false,false,false],risk:[0,0,0,0],carry:1,expected:[24,13,13,-11]},
  {bids:[5,2,3,2],taken:[1,2,3,7],bid:5,bidder:0,dash:[false,false,false,false],risk:[0,0,0,0],carry:1,expected:[-14,12,13,-5]},
  {bids:[8,0,2,1],taken:[5,0,4,4],bid:8,bidder:0,dash:[false,true,false,false],risk:[0,0,0,0],carry:2,expected:[-26,86,-4,-6]},
  {bids:[6,3,2,1],taken:[5,2,4,2],bid:6,bidder:0,dash:[false,false,false,false],risk:[0,0,0,0],carry:4,expected:[-44,-4,-8,-4]},
  {bids:[7,3,2,2],taken:[7,1,4,1],bid:7,bidder:0,dash:[false,false,false,false],risk:[0,0,0,0],carry:1,expected:[37,-2,-2,-1]},
  {bids:[5,3,2,1],taken:[5,2,4,2],bid:5,bidder:0,dash:[false,false,false,false],risk:[0,0,0,0],carry:1,expected:[35,-1,-2,-1]}
 ];
 for(const c of cases){
  const s=A.create({variant:'estimation',rand:seeded(42)});
  Object.assign(s,{...c,phase:'play',scores:[0,0,0,0],round:4});
  const old=JSON.parse(JSON.stringify(s));
  A.end(s);
  const successes=old.bids.filter((n,p)=>n===old.taken[p]).length;
  const over=old.bids.reduce((a,b)=>a+b,0)>13;
  const expected=old.bids.map((n,p)=>{
   if(!successes)return 0;
   const bonus=(p===old.bidder||n===old.bid?10:0)+(old.risk[p]*10)+(old.dash[p]?(over?25:33):0);
   return (n===old.taken[p]?10+n+bonus+(successes===1?10:0):-Math.abs(n-old.taken[p])-bonus-(successes===3?10:0))*old.carry;
  });
  assert.deepEqual(expected,c.expected,'Golden calculation mismatch '+JSON.stringify(c));
  assert.deepEqual(s.history.at(-1).delta,c.expected,'Golden scoring mismatch case '+JSON.stringify(c));
 }
 const s=A.create({variant:'estimation',rand:seeded(10)});
 s.bids=[0,1,2,3];s.taken=[5,5,1,2];s.bid=3;s.bidder=3;s.phase='play';
 A.end(s);assert.deepEqual(s.history.at(-1).delta,[0,0,0,0]);assert.equal(s.carry,2);
 s.bids=[1,2,3,4];s.taken=[5,5,2,1];s.phase='play';A.end(s);assert.equal(s.carry,4);
});
test('Game24: 500 seeded full 18-round matches; 9000 rounds and 117000 independently checked tricks',{timeout:450000},()=>{
 let matches=0,rounds=0,tricks=0,actions=0,restores=0,carryDoubles=0,dashCalls=0;
 for(let seed=1;seed<=500;seed++){
  const rand=seeded((seed*1000009+24)>>>0);
  let s=A.create({variant:'estimation',rand}),step=0;
  let oldScore=[...s.scores],oldCarry=s.carry,lastHist=0;
  dealOracle(s,1);
  for(;step<6000&&s.phase!=='over';step++){
   actions++;
   if(s.phase==='roundEnd'){
    A.next(s,rand);dealOracle(s,lastHist+1);
    oldScore=[...s.scores];oldCarry=s.carry;continue;
   }
   if(s.phase==='dash'){
    assert.ok(s.dash.filter(Boolean).length<=2);
    A.bot(s,rand);
    if(s.phase==='auction')dashCalls+=s.dash.filter(Boolean).length;
   }else if(s.phase==='auction'){
    A.bot(s,rand);
   }else if(s.phase==='estimate'){
    const p=s.turn,before=s.bids.filter(x=>x===null).length,options=A.choices(s,p);
    assert.ok(options.every(x=>{
     const n=+x.id.split(':')[1];
     return n<=s.bid&&n>=0&&!(before===1&&s.bids.reduce((a,b)=>a+(b||0),0)+n===13);
    }));
    A.bot(s,rand);
   }else if(s.phase==='play'){
    assert.deepEqual(sort(A.legal(s,s.turn)),sort(legalOracle(s,s.turn)));
    A.bot(s,rand);
    if(s.phase==='collect'){
     assert.equal(s.turn,trickWinner(s));
     assert.equal(s.trick.length,4);tricks++;
    }
   }else if(s.phase==='collect'){
    const before=JSON.parse(JSON.stringify(s));
    assert.equal(s.taken.reduce((a,b)=>a+b,0),s.played.length/4+1);
    A.collect(s);
    if(s.phase==='roundEnd'||s.phase==='over'){
     rounds++;lastHist++;
     endOracle(before,s,lastHist,oldScore,oldCarry);
     if(s.carry>1)carryDoubles++;
     oldScore=[...s.scores];oldCarry=s.carry;
    }
   }else assert.fail('Unexpected Estimation phase '+s.phase);
   if(step%277===0){
    const serial=JSON.stringify(s);s=JSON.parse(serial);
    assert.equal(JSON.stringify(s),serial);restores++;
   }
  }
  assert.equal(s.phase,'over','Estimation 18-round match blocked seed '+seed);
  assert.equal(s.history.length,18);
  matches++;
 }
 assert.equal(matches,500);assert.equal(rounds,9000);assert.equal(tricks,117000);
 assert.ok(restores>0);
 console.log(JSON.stringify({game:24,matches,rounds,tricks,actions,restores,carryDoubles,dashCalls}));
});
