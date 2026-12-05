const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../src/engines/rummy');
const C=require('../src/engines/cards');
const card=id=>C.deck().find(c=>c.id===id);

for(const variant of ['hand','hand-partner','hand-saudi','hand-saudi-partner']){
 test(variant+' keeps established fire-pickup rule when meld excludes discarded card',()=>{
  const s=R.create({variant});s.phase='draw';s.turn=0;s.opened[0]=true;
  s.hands[0]=['H7','H8','H9','D2'].map(card);s.discard=[card('C4')];s.stock=[card('D5')];
  assert.ok(R.choices(s,0).some(x=>x.id==='draw:discard'));
  R.draw(s,0,'discard');
  assert.equal(s.phase,'meld');assert.equal(s.mustMeld,true);
  assert.ok(s.hands[0].some(c=>c.id==='C4'));
  R.stage(s,0,['H7','H8','H9']);
  assert.equal(s.melded,true);
  R.discard(s,0,'C4');
  assert.equal(s.turn,1);
 });
}

test('Concan opened player cannot take unrelated discard even with another meld in hand',()=>{
 const s=R.create({variant:'concan',players:2});s.phase='draw';s.turn=0;s.opened[0]=true;
 s.hands[0]=['H7','H8','H9','D2'].map(card);s.discard=[card('C4')];
 const before=JSON.stringify(s);
 assert.ok(!R.choices(s,0).some(x=>x.id==='draw:discard'));
 assert.throws(()=>R.draw(s,0,'discard'),/السحب من النار/);
 assert.equal(JSON.stringify(s),before);
});

test('Concan unopened player cannot pick discard using opening that omits that card',()=>{
 const s=R.create({variant:'concan',players:2});s.phase='draw';s.turn=0;s.opened[0]=false;
 s.hands[0]=['H9','H10','H11','H12','H13','H14','S10','D10','C10','S11','D11','C11','D2'].map(card);
 s.discard=[card('C4')];s.threshold=51;
 assert.ok(R.opening(s,0,[...s.hands[0],s.discard[0]]),'unrelated opening must exist');
 assert.ok(!R.choices(s,0).some(x=>x.id==='draw:discard'));
 const before=JSON.stringify(s);
 assert.throws(()=>R.draw(s,0,'discard'),/السحب من النار/);
 assert.equal(JSON.stringify(s),before);
});
