'use strict';
/*
 * Independent Tawla31 move enumerator. Does not call backgammon.raw,
 * backgammon.sequences, or backgammon.apply to calculate expected moves.
 * Official published rules: https://blog.jawaker.com/31-rules/
 *
 * The rare six-point closure outcome is deliberately NOT asserted here:
 * its exact timing/score needs an unambiguous official reference (issue #49).
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Game=require('../src/engines/backgammon.js');
const seeded=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const at=(p,r)=>(r+12*p)%24;
const progress=(p,i)=>(i-12*p+24)%24;
const copy=s=>({...s,
 points:s.points.map(stack=>stack.slice()),
 bar:s.bar.slice(),off:s.off.slice(),released:s.released.slice()});
function independentSteps(s,p,die){
 if(s.bar[p])return [];
 const readyToBear=s.points.every((a,i)=>!a.includes(p)||progress(p,i)>=18);
 const advanced=s.points.some((a,i)=>a.includes(p)&&progress(p,i)>0);
 const out=[];
 for(let from=0;from<24;from++){
  const stack=s.points[from],r=progress(p,from);
  if(stack.at(-1)!==p)continue;
  if(r===0&&!s.released[p]&&advanced)continue;
  const target=r+die;
  if(target>=24){
   if(!readyToBear)continue;
   const moreDistant=s.points.some((a,i)=>a.includes(p)&&progress(p,i)<r);
   if(target===24||!moreDistant)out.push({from,to:24,die});
  }else{
   const to=at(p,target);
   if(s.points[to].includes(1-p))continue;
   out.push({from,to,die});
  }
 }
 return out;
}
function independentAfter(s,p,m){
 const next=copy(s);
 next.points[m.from].pop();
 if(m.to===24)next.off[p]++;
 else{
  next.points[m.to].push(p);
  if(progress(p,m.to)>=12)next.released[p]=true;
 }
 return next;
}
function independentPaths(s,p,dice){
 if(!dice.length)return [[]];
 const paths=[];
 for(const die of new Set(dice)){
  const remaining=dice.slice();
  remaining.splice(remaining.indexOf(die),1);
  for(const first of independentSteps(s,p,die)){
   for(const tail of independentPaths(independentAfter(s,p,first),p,remaining))
    paths.push([first,...tail]);
  }
 }
 return paths.length?paths:[[]];
}
function independentLegal(s){
 if(s.phase!=='move')return [];
 const paths=independentPaths(s,s.turn,s.remaining);
 const maxSteps=Math.max(...paths.map(seq=>seq.length));
 let candidates=paths.filter(seq=>seq.length===maxSteps);
 if(maxSteps===1&&new Set(s.remaining).size>1){
  const greatest=Math.max(...candidates.map(seq=>seq[0].die));
  candidates=candidates.filter(seq=>seq[0].die===greatest);
 }
 return [...new Set(candidates.filter(seq=>seq.length).map(seq=>{
  const m=seq[0];
  return [m.from,m.to,m.die].join(':');
 }))].sort();
}
test('Game40: independent legal first moves match engine on reachable two-seat games', {timeout:180000},()=>{
 let compared=0,mixedDice=0,headLocked=0,saved=0;
 const seatCounts=[0,0];
 for(let seed=1;seed<=24;seed++){
  const random=seeded((400000+seed*1979)>>>0);
  const oldRandom=Math.random;
  let state=Game.create({variant:'tawla31',rand:random});
  Math.random=random;
  try{
   for(let step=0;step<180&&state.phase!=='over';step++){
    if(state.phase==='roll')Game.roll(state,state.turn,random);
    if(state.phase!=='move')continue;
    assert.deepEqual(state.bar,[0,0]);
    const actual=Game.legal(state).map(m=>[m.from,m.to,m.die].join(':')).sort();
    const expected=independentLegal(state);
    assert.deepEqual(actual,expected,
     'source moves differ on seed='+seed+' step='+step+
     ' player='+state.turn+' remaining='+JSON.stringify(state.remaining));
    seatCounts[state.turn]++;
    compared++;
    if(state.remaining.length===2&&new Set(state.remaining).size===2)mixedDice++;
    if(!state.released[state.turn])headLocked++;
    if(step%37===0){
     const snapshot=JSON.stringify(state);
     state=JSON.parse(snapshot);
     assert.equal(JSON.stringify(state),snapshot);
     saved++;
    }
    Game.bot(state);
   }
  }finally{Math.random=oldRandom;}
 }
 assert.ok(compared>=1500,'insufficient reachable positions '+compared);
 assert.ok(mixedDice>=200,'insufficient two-die positions '+mixedDice);
 assert.ok(headLocked>=24,'insufficient locked-head positions '+headLocked);
 assert.ok(seatCounts.every(n=>n>=400),
  'both seats must be exercised enough: '+JSON.stringify(seatCounts));
 assert.ok(saved>=24,'missing JSON round-trip checkpoints');
 console.log(JSON.stringify({game:40,compared,mixedDice,headLocked,saved,seatCounts,
  independentOracle:true}));
});
