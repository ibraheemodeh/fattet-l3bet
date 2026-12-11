const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../src/engines/rummy');
const C=require('../src/engines/cards');
const c=(id,copy=0)=>({...C.deck().find(card=>card.id===id),id:copy+'-'+id});
test('opening can use both physical copies of a card in different runs',()=>{
 for(const variant of ['hand','concan','hand-saudi']){
  const s=R.create({variant});
  s.hands[0]=[c('S8'),c('S9'),c('S10'),c('S10',1),c('S11'),c('S12'),c('D2')];
  const melds=R.opening(s,0);assert.ok(melds,variant);
  const ids=melds.flat();assert.equal(new Set(ids).size,ids.length);
  assert.ok(ids.includes('0-S10'));assert.ok(ids.includes('1-S10'));
 }
});
test('opening can reserve a natural card by substituting a joker in another run',()=>{
 const s=R.create({variant:'hand'}),j={id:'RJ0',s:'R',r:16,joker:true};
 s.hands[0]=[c('S8'),c('S9'),c('S10'),c('S11'),c('S12'),j,c('D2')];
 const melds=R.opening(s,0);assert.ok(melds);assert.ok(melds.flat().includes('RJ0'));
 assert.equal(new Set(melds.flat()).size,melds.flat().length);
});
