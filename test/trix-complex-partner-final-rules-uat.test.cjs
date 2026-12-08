'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Trix=require('../src/engines/trix.js');
function seeded(seed){let x=seed>>>0;return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296;}}
function start(n){return Trix.create({variant:'trix-complex-partner',complex:true,partner:true,rand:seeded(n)});}
test('Game05 owner is holder of seven of hearts and all 52 cards are dealt exactly once',()=>{
 for(let n=1;n<=250;n++){const s=start(n);
  assert.equal(s.king,s.hands.findIndex(h=>h.some(c=>c.id==='H7')));
  assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
  assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
  assert.deepEqual([...s.remaining],['complex','sequence']);
  assert.equal(s.closedDoubling,true);
 }
});
test('Complex/sequence can be chosen in either order; invalid switching is rejected',()=>{
 for(const contract of ['complex','sequence']){const s=start(10);Trix.choose(s,s.king,contract);
  assert.equal(s.contract,contract);
  assert.equal(s.remaining.length,1);
  assert.throws(()=>Trix.choose(s,s.king,s.remaining[0]),/غير متاحة/);
 }
});
test('private doubling hides Queen/King declarations until every seat has finished',()=>{
 const s=start(13);Trix.choose(s,s.king,'complex');
 const all=[];
 for(let i=0;i<4;i++){const p=s.turn,ids=Trix.eligible(s,p).map(c=>c.id);
  assert.ok(ids.every(id=>id==='H13'||['S12','H12','D12','C12'].includes(id)));
  assert.throws(()=>Trix.double(s,p,['S3']),/لا يمكن تدبيلها/);
  Trix.double(s,p,ids);all.push(...ids);
  if(i<3){assert.equal(Object.keys(s.doubles).length,0);assert.equal(s.phase,'double');}
 }
 assert.equal(s.phase,'play');assert.equal(s.turn,s.king);
 assert.equal(Object.keys(s.doubles).length,5);assert.equal(all.length,5);
 assert.equal(Object.keys(s.pendingDoubles).length,0);
});
test('doubled K of hearts: +75 to declarer, -165 to taker, including -15 trick',()=>{
 const s=start(37);s.contract='complex';s.phase='play';s.turn=3;
 s.trick=[{p:0,card:{id:'H2',s:'H',r:2}},{p:1,card:{id:'H13',s:'H',r:13}},
  {p:2,card:{id:'H14',s:'H',r:14}}];
 s.hands[3]=[{id:'H7',s:'H',r:7}];s.doubles={H13:1};
 s.delta=[0,0,0,0];s.personalTricks=[0,0,0,0];s.taken=0;
 Trix.play(s,3,'H7');
 assert.equal(s.turn,2);assert.equal(s.phase,'collect');
 assert.deepEqual(Array.from(s.delta),[0,75,-165,0]);
 assert.equal(s.personalTricks[2],1);
});
test('Trix layout starts with J and forbids passing while a playable card exists',()=>{
 const s=start(300);Trix.choose(s,s.king,'sequence');
 const p=s.hands.findIndex(h=>h.some(c=>c.id==='H11'));s.turn=p;
 assert.ok(Trix.legal(s,p).includes('H11'));
 assert.throws(()=>Trix.pass(s,p),/لديك ورقة متاحة/);
 Trix.play(s,p,'H11');assert.deepEqual({lo:s.board.H.lo,hi:s.board.H.hi},{lo:11,hi:11});
});
test('300 seeded full four-kingdom partnerships, mixed contract order and random doubles',()=>{
 for(let seed=1;seed<=300;seed++){
  const rand=seeded(120000+seed),s=Trix.create({variant:'trix-complex-partner',complex:true,partner:true,rand});
  const first=s.king;let steps=0;
  while(s.phase!=='over'&&++steps<1300){
   if(s.phase==='roundEnd')Trix.next(s,rand);
   else if(s.phase==='contract'){
    const prefer=(s.kingdom+seed)%2?'complex':'sequence';
    Trix.choose(s,s.turn,s.remaining.includes(prefer)?prefer:s.remaining[0]);
   }else if(s.phase==='double'){
    Trix.double(s,s.turn,Trix.eligible(s,s.turn).filter(()=>rand()<.55).map(c=>c.id));
   }else if(s.phase==='play'||s.phase==='sequence'){
    const legal=Trix.legal(s,s.turn);
    if(!legal.length){assert.equal(s.phase,'sequence');Trix.pass(s,s.turn);}
    else Trix.play(s,s.turn,legal[Math.floor(rand()*legal.length)]);
   }else if(s.phase==='collect')Trix.collect(s);
   else throw Error('Unknown Game05 phase '+s.phase);
  }
  assert.equal(s.phase,'over','seed '+seed+' at '+s.phase);
  assert.equal(s.history.length,8,'eight contracts');
  assert.equal(s.king,(first+3)%4,'four kingdom ownership cycle');
  assert.equal(s.scores.reduce((a,b)=>a+b,0),0,'total zero-sum');
  for(let k=0;k<4;k++){
   const pair=s.history.slice(k*2,k*2+2);
   assert.deepEqual(pair.map(x=>x.contract).sort(),['complex','sequence']);
   for(const h of pair)assert.equal(h.delta.reduce((a,b)=>a+b,0),h.contract==='complex'?-500:500);
  }
 }
});
