const {test}=require('node:test');const assert=require('node:assert/strict');const R=require('../src/engines/rummy');
const variants=['hand','hand-partner','hand-saudi','hand-saudi-partner','banakil'];
for(const variant of variants)test('Rummy '+variant+': reject unknown draw source without mutating stock, fire or turn',()=>{
 const s=R.create({variant});R.discard(s,s.turn,s.hands[s.turn][0].id);
 const snapshot=JSON.stringify(s);
 for(const from of [undefined,null,'','garbage','fire','stockpile',0]){
  assert.throws(()=>R.draw(s,s.turn,from),/مصدر السحب غير صالح/);
  assert.equal(JSON.stringify(s),snapshot);
 }
 const oldStock=s.stock.length,p=s.turn;
 R.draw(s,p,'stock');assert.equal(s.phase,'meld');assert.equal(s.turn,p);assert.equal(s.stock.length,oldStock-1);
});
test('Rummy: empty stock recycles all fire cards except top and conserves unique cards',()=>{
 const s=R.create({variant:'hand'});R.discard(s,s.turn,s.hands[s.turn][0].id);
 const top=s.discard[0],rest=s.stock.splice(0);
 s.discard.unshift(...rest);assert.equal(s.stock.length,0);
 const oldTop=s.discard.at(-1);assert.equal(oldTop.id,top.id);
 R.draw(s,s.turn,'stock');
 assert.equal(s.discard.length,1);assert.equal(s.discard[0].id,oldTop.id);
 assert.equal(s.phase,'meld');
 const all=[...s.hands.flat(),...s.stock,...s.discard,...s.melds.flatMap(g=>g.cards),...s.pending.flatMap(g=>g.cards)];
 assert.equal(all.length,106);assert.equal(new Set(all.map(c=>c.id)).size,106);
});
test('Rummy: no stock and only top fire card safely ends round as draw',()=>{
 const s=R.create({variant:'hand'});R.discard(s,s.turn,s.hands[s.turn][0].id);
 // This fixture intentionally isolates termination; cards are not conserved here.
 s.stock=[];s.discard=s.discard.slice(-1);
 R.draw(s,s.turn,'stock');
 assert.equal(s.phase,'roundEnd');assert.equal(s.history.length,1);assert.equal(s.history[0].winner,null);
 assert.deepEqual(s.history[0].delta,[0,0,0,0]);
});
