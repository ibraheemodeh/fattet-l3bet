const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../src/engines/rummy');
const C=require('../src/engines/cards');
const card=id=>C.deck().find(c=>c.id===id);
function setup(discard){
 const s=R.create({variant:'concan',players:2});
 s.turn=0;s.phase='draw';s.opened=[true,false];s.hands[0]=['S3','S4','S5','H9','D9','C9','D2'].map(card);
 s.discard=[card(discard)];s.stock=[card('H2')];return s;
}
test('opened Concan cannot pick an unrelated discard just because another meld exists',()=>{
 const s=setup('C12'),before=JSON.stringify(s);
 assert.equal(R.choices(s,0).some(x=>x.id==='draw:discard'),false);
 assert.throws(()=>R.draw(s,0,'discard'),/يتطلب تنزيل مجموعة/);
 assert.equal(JSON.stringify(s),before,'rejected draw must not mutate state');
 assert.equal(R.choices(s,0).some(x=>x.id==='draw:stock'),true);
 R.draw(s,0,'stock');
 assert.equal(s.phase,'meld');
});
test('opened Concan can pick a discard that completes a legal meld',()=>{
 const s=setup('S6');
 assert.equal(R.choices(s,0).some(x=>x.id==='draw:discard'),true);
 R.draw(s,0,'discard');
 assert.equal(s.hands[0].some(c=>c.id==='S6'),true);
 assert.equal(s.mustMeld,true);
 assert.equal(s.discard.length,0);
});
test('opened Concan cannot take discard if using it would consume entire hand',()=>{
 const s=setup('S6');
 s.hands[0]=['S3','S4'].map(card);
 assert.equal(R.choices(s,0).some(x=>x.id==='draw:discard'),false);
 assert.throws(()=>R.draw(s,0,'discard'),/يتطلب تنزيل مجموعة/);
});
