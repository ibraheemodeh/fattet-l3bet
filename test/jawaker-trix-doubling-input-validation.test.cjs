const {test}=require('node:test');const assert=require('node:assert/strict');const Trix=require('../src/engines/trix');const card=(s,r)=>({id:s+r,s,r});
test('Jawaker Trix King and Queens: duplicate or foreign doubling declarations must not alter state',()=>{
 const s=Trix.create();s.king=0;s.turn=0;Trix.choose(s,0,'queens');
 s.hands[0]=[card('H',12),card('D',12),card('S',8)];
 const before=JSON.stringify(s);
 for(const ids of [['H12','H12'],['C12'],null,'H12']){
  assert.throws(()=>Trix.double(s,0,ids));
  assert.equal(JSON.stringify(s),before);
 }
 Trix.double(s,0,['H12','D12']);
 assert.equal(s.doubles.H12,0);assert.equal(s.doubles.D12,0);
 assert.equal(s.doubledTurns,1);assert.equal(s.turn,1);
});
test('Jawaker Trix: ordinary contracts cannot double cards outside the active contract',()=>{
 const s=Trix.create();s.king=0;s.turn=0;Trix.choose(s,0,'king');
 s.hands[0]=[card('S',12),card('H',13)];
 const prev=JSON.stringify(s);
 assert.throws(()=>Trix.double(s,0,['S12']));
 assert.equal(JSON.stringify(s),prev);
 Trix.double(s,0,['H13']);
 assert.equal(s.doubles.H13,0);
});
