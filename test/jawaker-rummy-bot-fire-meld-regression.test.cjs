const {test}=require('node:test'),assert=require('node:assert/strict');const R=require('../src/engines/rummy');const C=require('../src/engines/cards');const card=id=>C.deck().find(c=>c.id===id);
for(const variant of ['hand','hand-partner','hand-saudi','hand-saudi-partner']){
 test('Rummy bot fire-choice '+variant+': legal fire draw can use a different hand meld',()=>{
  const s=R.create({variant});s.phase='draw';s.turn=0;s.opened[0]=true;
  s.hands[0]=['H7','H8','H9','D2'].map(card);
  s.discard=[card('C4')];s.stock=[card('D5')];s.melds=[];s.pending=[];s.mustMeld=false;
  const legal=R.choices(s,0).map(x=>x.id);assert.ok(legal.includes('draw:discard'));
  R.bot(s);assert.equal(s.phase,'meld');assert.equal(s.hands[0].some(c=>c.id==='C4'),true);
  assert.equal(s.discard.length,0);assert.equal(s.mustMeld,true);
  R.bot(s);assert.ok(s.melds.some(g=>g.cards.length>=3));assert.equal(s.melded,true);
  R.bot(s);assert.equal(s.phase,'draw');assert.equal(s.turn,1);
 });
}
