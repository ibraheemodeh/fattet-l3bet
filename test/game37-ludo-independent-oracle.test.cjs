'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Race=require('../src/engines/race');
function expectedMove(s,p,i){
 const r=s.positions[p][i],roll=s.dice;
 if(!Number.isInteger(roll)||roll<1||roll>6||r===56)return null;
 const result=s.positions.map(a=>a.slice());
 const at=position=>(p*13+position)%52;
 const opposing=(abs)=>s.positions.flatMap((a,q)=>q===p?[]:a.map((v,j)=>({q,j,v})).filter(o=>o.v>=0&&o.v<=50&&(o.q*13+o.v)%52===abs));
 const barrier=abs=>{const counts=new Map();for(const x of opposing(abs))counts.set(x.q,(counts.get(x.q)||0)+1);return [...counts.values()].some(n=>n>=2);};
 if(r===-1){
  if(roll!==6||barrier(at(0)))return null;
  result[p][i]=0;return result;
 }
 if(r+roll>56)return null;
 for(let pos=r+1;pos<=r+roll;pos++){
  if(pos>=51)continue;
  const abs=at(pos);
  if(barrier(abs))return null;
  const isSafe=abs%13===0||abs%13===8;
  if(pos===r+roll&&!isSafe){
   for(const x of opposing(abs))result[x.q][x.j]=-1;
  }
 }
 result[p][i]=r+roll;
 return result;
}
function seeded(n){let x=n>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
function referenceChoices(s){
 const opts=Race.choices(s);
 const map=new Map(opts.filter(o=>o.id.startsWith('move:')).map(o=>[o.id,o]));
 for(let i=0;i<4;i++){
  const expected=expectedMove(s,s.turn,i),item=map.get('move:'+i);
  assert.equal(!!item,!!expected,('legal-choice mismatch for pawn '+i+' seed '+s.seed));
  if(item)assert.deepEqual(item.positions,expected,'move state mismatched independent oracle for '+item.id);
 }
 if(!map.size)assert.deepEqual(opts.map(x=>x.id),['pass'],'no legal action but no pass');
 return opts;
}
test('Game 37: independently replay 150 complete 2/3/4-seat quick Ludo matches with legal move and capture oracle',()=>{
 let audited=0,turns=0;
 for(const players of [2,3,4])for(let seed=1;seed<=50;seed++){
  const s=Race.create({variant:'ludo',players,quick:true});
  const random=seeded(seed+players*701);
  s.seed=seed;
  for(let t=0;t<5000&&s.phase!=='over';t++){
   const p=s.turn,before=JSON.stringify(s.positions),phase=s.phase;
   if(phase==='move')referenceChoices(s);
   Race.bot(s,random);
   assert.ok(s.positions.every(a=>a.every(x=>Number.isInteger(x)&&x>=-1&&x<=56)),'invalid pawn position');
   if(phase==='roll')assert.equal(JSON.stringify(s.positions),before,'rolling cannot move any pawn');
   if(phase==='move')assert.ok(s.moves>0);
   if(t%59===0)assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
   turns++;
  }
  assert.equal(s.phase,'over','quick independent game stuck seed '+seed+' players '+players);
  assert.ok(s.winners.length===1&&Race.seats(s).includes(s.winners[0]),'invalid winner seat');
  assert.ok(s.positions[s.winners[0]].some(x=>x===56),'winner lacks final pawn');
  audited++;
 }
 assert.equal(audited,150);
 assert.ok(turns>1500);
});
test('Game 37: independent golden safe/capture/barrier/exact-home move checkpoints',()=>{
 const s=Race.create({variant:'ludo',players:4,quick:true});
 s.phase='move';s.turn=0;s.dice=1;s.positions[0]=[10,-1,-1,-1];
 s.positions[1]=[50,-1,-1,-1]; // absolute 11 on opponent's track
 let opt=Race.choices(s).find(x=>x.id==='move:0');
 assert.ok(opt);assert.equal(opt.positions[1][0],-1,'unprotected opponent must be captured');
 s.positions[0][0]=7;s.positions[1][0]=47; // abs8 is a star and cannot be captured
 opt=Race.choices(s).find(x=>x.id==='move:0');
 assert.ok(opt);assert.equal(opt.positions[1][0],47,'star safety');
 s.positions[0][0]=10;s.positions[1][0]=[50,50,-1,-1][0];s.positions[1][1]=50;
 assert.equal(Race.choices(s).some(x=>x.id==='move:0'),false,'two opposing pieces blockade');
 s.positions[0][0]=54;s.dice=3;s.positions[1]=[-1,-1,-1,-1];
 assert.equal(Race.choices(s).some(x=>x.id==='move:0'),false,'overshooting final space');
 s.dice=2;
 assert.ok(Race.choices(s).some(x=>x.id==='move:0'),'exact finish must be legal');
});
