'use strict';
/*
 * Game39 Mahbooseh dice priority, independent of backgammon.legal/raw/sequences.
 * Official priority: use the most dice possible; when only one of two different
 * dice can be used, the larger die takes precedence.
 * https://blog.jawaker.com/tawla-fix/
 * https://blog.jawaker.com/mahboseh-rules/
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const B=require('../src/engines/backgammon.js');
const seeded=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const clone=s=>({...s,points:s.points.map(x=>x.slice()),off:s.off.slice(),
 bar:s.bar.slice(),released:s.released.slice()});
const distance=(p,i)=>p===0?i:23-i;
const target=(p,r)=>p===0?r:23-r;

/* Independent step generator for Mahbooseh only. Does not call B.raw/B.legal. */
function possible(s,p,die){
 const out=[];
 if(s.bar[p])return out; // Mahbooseh traps, never hits to the bar.
 const allHome=s.points.every((stack,i)=>!stack.includes(p)||distance(p,i)>=18);
 const pinnedHome=s.points.some((stack,i)=>distance(p,i)>=18&&
   stack.includes(p)&&stack[stack.length-1]!==p);
 for(let from=0;from<24;from++){
  const stack=s.points[from];
  if(stack[stack.length-1]!==p)continue;
  const r=distance(p,from),next=r+die;
  if(next>=24){
   if(!allHome||pinnedHome)continue;
   const fartherExists=s.points.some((a,i)=>a.includes(p)&&distance(p,i)<r);
   if(next===24||!fartherExists)out.push({from,to:24,die});
  }else{
   const to=target(p,next),dest=s.points[to];
   const other=dest.filter(x=>x!==p).length;
   if(other>=2||(dest.length>1&&dest[dest.length-1]!==p))continue;
   out.push({from,to,die});
  }
 }
 return out;
}
function moveCopy(s,p,m){
 const after=clone(s);
 after.points[m.from].pop();
 if(m.to===24)after.off[p]++;
 else after.points[m.to].push(p);
 return after;
}
function independentPaths(s,p,dice){
 if(!dice.length)return [[]];
 const all=[];
 for(const die of new Set(dice)){
  const remaining=dice.slice();remaining.splice(remaining.indexOf(die),1);
  for(const first of possible(s,p,die))
   for(const tail of independentPaths(moveCopy(s,p,first),p,remaining))
    all.push([first,...tail]);
 }
 return all.length?all:[[]];
}
function independentLegal(s){
 const paths=independentPaths(s,s.turn,s.remaining);
 const most=Math.max(...paths.map(p=>p.length));
 let eligible=paths.filter(p=>p.length===most);
 if(most===1&&new Set(s.remaining).size>1){
  const largest=Math.max(...eligible.map(p=>p[0].die));
  eligible=eligible.filter(p=>p[0].die===largest);
 }
 return [...new Set(eligible.filter(p=>p.length).map(p=>{
  const m=p[0];return [m.from,m.to,m.die].join(':');
 }))].sort();
}

function oneChecker(progress,dice){
 let count=0;
 const s=B.create({variant:'mahbooseh',rand:()=>count++%2?.85:.15});
 s.points=Array.from({length:24},()=>[]);
 s.points[progress]=[0];
 s.off=[14,15];s.bar=[0,0];s.turn=0;s.phase='move';
 s.dice=dice.slice();s.remaining=dice.slice();
 return s;
}

test('Game39: every pair of distinct dice chooses higher if only one move is possible',()=>{
 let pairs=0;
 for(let low=1;low<=6;low++)for(let high=low+1;high<=6;high++){
  const s=oneChecker(23,[low,high]);
  const legal=B.legal(s).map(x=>x.die);
  assert.deepEqual(legal,[high],'priority for '+low+','+high);
  assert.deepEqual(B.legal(s).map(x=>[x.from,x.to,x.die].join(':')).sort(),
   independentLegal(s));
  const old=JSON.stringify(s);
  assert.throws(()=>B.act(s,0,'23:24:'+low),/استخدم أكبر عدد/);
  assert.equal(JSON.stringify(s),old,'wrong die must not mutate saved state');
  pairs++;
 }
 assert.equal(pairs,15);
});

test('Game39: seat 1 must also take larger die and rejected lower die cannot mutate state',()=>{
 let pairs=0;
 for(let low=1;low<=6;low++)for(let high=low+1;high<=6;high++){
  const s=oneChecker(0,[low,high]);
  s.points[0]=[1];s.off=[15,14];s.turn=1;
  const legal=B.legal(s).map(m=>[m.from,m.to,m.die].join(':'));
  assert.deepEqual(legal,['0:24:'+high],'seat 1 priority for '+low+','+high);
  assert.deepEqual(legal,independentLegal(s));
  const saved=JSON.stringify(s);
  assert.throws(()=>B.act(s,1,'0:24:'+low),/استخدم أكبر عدد/);
  assert.equal(JSON.stringify(s),saved,'rejected move must not change persistent state');
  B.act(s,1,'0:24:'+high);
  assert.equal(s.phase,'over');
  assert.deepEqual(s.winners,[1]);
  assert.equal(s.off[1],15);
  pairs++;
 }
 assert.equal(pairs,15);
});

test('Game39: smaller die must play first if that permits both dice to be used',()=>{
 const s=oneChecker(19,[2,5]);
 const legal=B.legal(s);
 assert.deepEqual(legal.map(x=>x.die),[2]);
 assert.deepEqual(legal.map(x=>[x.from,x.to,x.die].join(':')).sort(),independentLegal(s));
 assert.throws(()=>B.act(s,0,'19:24:5'),/استخدم أكبر عدد/);
 assert.equal(s.points[19].length,1);
 B.act(s,0,[legal[0].from,legal[0].to,legal[0].die].join(':'));
 assert.deepEqual(s.remaining,[5]);
 const second=B.legal(s);
 assert.equal(second.length,1);
 assert.equal(second[0].die,5);
 B.act(s,0,[second[0].from,second[0].to,second[0].die].join(':'));
 assert.equal(s.off[0],15);
 assert.equal(s.phase,'over');
});

test('Game39: independent dice oracle on at least 2500 reachable turns with 24 fixed seeds',()=>{
 let compared=0,mixed=0,restored=0;
 for(let seed=1;seed<=24;seed++){
  const rand=seeded(390001+seed*313),savedRandom=Math.random;
  let s=B.create({variant:'mahbooseh',rand});
  Math.random=rand;
  try{
   for(let step=0;step<160&&s.phase!=='over';step++){
    if(s.phase==='roll')B.roll(s,s.turn,rand);
    if(s.phase!=='move')continue;
    const actual=B.legal(s).map(x=>[x.from,x.to,x.die].join(':')).sort();
    const expected=independentLegal(s);
    assert.deepEqual(actual,expected,'seed '+seed+', step '+step+
     ', dice '+JSON.stringify(s.remaining));
    compared++;
    if(s.remaining.length===2&&new Set(s.remaining).size===2)mixed++;
    if(step%31===0){
     const json=JSON.stringify(s);
     s=JSON.parse(json);
     assert.equal(JSON.stringify(s),json);
     restored++;
    }
    B.bot(s);
   }
  }finally{Math.random=savedRandom;}
 }
 assert.ok(compared>=2500,'insufficient reachable board states: '+compared);
 assert.ok(mixed>=900,'insufficient mixed-die decisions: '+mixed);
 assert.ok(restored>=20,'insufficient persisted-state checks: '+restored);
 console.log(JSON.stringify({game:39,independentStates:compared,
  distinctDieStates:mixed,persistenceChecks:restored}));
});
