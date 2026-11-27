const {test}=require('node:test');const assert=require('node:assert/strict');
const P=require('../src/engines/penalties');const C=require('../src/engines/cards');
const card=id=>C.deck().find(c=>c.id===id);
for(const variant of ['leekha','bent']){
 test(variant+': invalid exchange inputs cannot remove cards or advance turn',()=>{
  const s=P.create({variant}),before=JSON.stringify(s),p=s.turn;
  for(const ids of [undefined,null,'',{},[],[s.hands[p][0].id,s.hands[p][0].id,s.hands[p][1].id],[s.hands[p][0].id,s.hands[p][1].id,'not-my-card']]){
   assert.throws(()=>P.exchange(s,p,ids),'invalid exchange '+String(ids));
   assert.equal(JSON.stringify(s),before);
  }
  const three=s.hands[p].slice(0,3).map(c=>c.id);
  P.exchange(s,p,three);assert.equal(s.turn,(p+1)%4);
  assert.deepEqual(s.exchanges[p],three);
 });
}
test('Bint Sabeet: repeated doubling declaration is rejected atomically',()=>{
 const s=P.create({variant:'bent'});s.phase='declare';s.turn=0;s.hands[0]=[card('S12'),card('D10'),card('H8')];
 const before=JSON.stringify(s);
 for(const ids of [undefined,null,'S12',{},['S12','S12'],['D10','D10'],['S12','H8'],['C12']]){
  assert.throws(()=>P.declare(s,0,ids),'invalid declaration');
  assert.equal(JSON.stringify(s),before);
 }
 P.declare(s,0,['S12','D10'],true);
 assert.equal(s.doubles.S12,0);
 assert.equal(s.doubles.D10,0);
 assert.equal(s.minus[0],true);
 assert.equal(s.turn,1);
 assert.equal(s.declared,1);
});
test('Bint Sabeet: normal no-double declaration remains legal',()=>{
 const s=P.create({variant:'bent'});s.phase='declare';s.turn=0;
 P.declare(s,0,[],false);
 assert.deepEqual(s.doubles,{});assert.equal(s.declared,1);assert.equal(s.turn,1);
});
