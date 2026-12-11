'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Baloot=require('../src/engines/baloot');

// Source: https://blog.jawaker.com/baloot-rules/
// Sun: multiply abnat by two and divide by ten; exact half of ten remains a half point.
// Hukm: divide by ten, discard an exact half; round up above half.
for(const [mode,raw,expected] of [
 ['sun',104,20],['sun',105,21],['sun',106,22],
 ['hukm',154,15],['hukm',155,15],['hukm',156,16]
]){
 test('Jawaker Baloot official rounding: '+mode+' '+raw+' abnat => '+expected,()=>{
  assert.equal(Baloot.rounded({mode},raw),expected);
 });
}
test('Jawaker Baloot official auction: Sun can supersede provisional Hukm on first buying round',()=>{
 const s=Baloot.create({rand:()=>0.23});
 const offerId=s.offer.id;
 Baloot.act(s,0,'buy:hukm:'+s.offer.s);
 assert.equal(s.phase,'buy');assert.equal(s.mode,'hukm');assert.equal(s.buyer,0);
 assert.ok(Baloot.choices(s,1).some(x=>x.id==='buy:sun'));
 Baloot.act(s,1,'buy:sun');
 assert.equal(s.mode,'sun');assert.equal(s.buyer,1);assert.equal(s.trump,null);
 assert.deepEqual(s.hands.map(h=>h.length),[8,8,8,8]);
 assert.equal([...s.hands.flat()].filter(c=>c.id===offerId).length,1,'purchase card allocated exactly once');
});

test('Jawaker Baloot: closed Hukm prevents leading trump when another suit is held',()=>{
 const s=Baloot.create({rand:()=>0.23});
 const c=(suit,rank)=>({id:suit+rank,s:suit,r:rank});
 s.phase='play';s.mode='hukm';s.trump='S';s.turn=0;s.trick=[];
 s.hands[0]=[c('S',14),c('H',10)];s.closed=true;
 assert.deepEqual(Baloot.legal(s,0),['H10']);
 const before=JSON.stringify(s);
 assert.throws(()=>Baloot.play(s,0,'S14'),/اتبع نوع الورقة وقواعد الحكم/);
 assert.equal(JSON.stringify(s),before,'illegal lead must not mutate state');
 s.closed=false;
 assert.deepEqual(Baloot.legal(s,0),['S14','H10']);
});
