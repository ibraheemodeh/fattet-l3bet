const {test}=require('node:test'), assert=require('node:assert/strict');
const {Domino}=require('../src/engines/table');

test('Jawaker two-player Dominoes: 28 unique tiles, seven per player and 14 in stock',()=>{
 const s=Domino.create({partner:false});
 assert.equal(s.count,2);
 assert.deepEqual(s.hands.map(h=>h.length),[7,7]);
 assert.equal(s.stock.length,14);
 assert.equal(s.target,100);
 const all=[...s.hands.flat(),...s.stock];
 assert.equal(all.length,28);
 assert.equal(new Set(all.map(t=>t.id)).size,28);
 assert.ok(all.every(t=>t.a>=0&&t.a<=6&&t.b>=0&&t.b<=6&&t.a<=t.b));
 const doubles=s.hands.flat().filter(t=>t.a===t.b);
 if(doubles.length){
  const first=s.hands[s.turn].find(t=>t.id===s.firstTile);
  assert.ok(first&&first.a===first.b);
  assert.equal(first.a,Math.max(...doubles.map(t=>t.a)));
  assert.deepEqual(Domino.legal(s).map(t=>t.id),[s.firstTile]);
 }
});

test('Jawaker partnered Dominoes: all 28 tiles dealt across four, double six must lead',()=>{
 const s=Domino.create({partner:true});
 assert.equal(s.count,4);
 assert.deepEqual(s.hands.map(h=>h.length),[7,7,7,7]);
 assert.equal(s.stock.length,0);
 assert.equal(s.hands.flat().length,28);
 assert.equal(s.firstTile,'6-6');
 assert.ok(s.hands[s.turn].some(t=>t.id==='6-6'));
 assert.deepEqual(Domino.legal(s).map(t=>t.id),['6-6']);
});
