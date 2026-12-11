const {test}=require('node:test'),assert=require('node:assert/strict');
const {Solitaire}=require('../src/engines/puzzles');
test('draws three in stock order and undo restores exact cards',()=>{
 const s=Solitaire.create(),before=JSON.parse(JSON.stringify(s)),top=s.stock.slice(-3).reverse().map(c=>c.id);
 Solitaire.draw(s);assert.equal(s.stock.length,21);assert.deepEqual(s.waste.map(c=>c.id),top);assert.ok(s.waste.every(c=>c.up));
 Solitaire.undo(s);assert.deepEqual(s,before);
});
test('draw handles the last one or two cards and recycles in order',()=>{
 const s=Solitaire.create();s.stock=s.stock.slice(-2);const top=s.stock.slice().reverse().map(c=>c.id);
 Solitaire.draw(s);assert.equal(s.stock.length,0);assert.deepEqual(s.waste.map(c=>c.id),top);
 Solitaire.draw(s);assert.equal(s.waste.length,0);assert.deepEqual(s.stock.map(c=>c.id),top.slice().reverse());
 Solitaire.draw(s);assert.deepEqual(s.waste.map(c=>c.id),top);
});
