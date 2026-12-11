const {test}=require('node:test'), assert=require('node:assert/strict');
const Spider=require('../src/engines/spider');
const Tonj=require('../src/engines/tonj');
const Backgammon=require('../src/engines/backgammon');

test('Jawaker Spider: 104 same-suit cards, 10 columns, 50 stock, no draw when a column is empty',()=>{
 const s=Spider.create({suits:1});
 assert.equal(s.tableau.length,10);
 assert.deepEqual(s.tableau.map(x=>x.length),[6,6,6,6,5,5,5,5,5,5]);
 assert.equal(s.stock.length,50);
 assert.equal(s.tableau.flat().length+s.stock.length,104);
 assert.equal(new Set([...s.tableau.flat(),...s.stock].map(x=>x.id)).size,104);
 assert.equal(new Set([...s.tableau.flat(),...s.stock].map(x=>x.s)).size,1);
 s.tableau[9]=[];
 assert.throws(()=>Spider.draw(s),/فارغة/);
});
test('Jawaker Tonj: 104 unique cards between two players; each reserve starts with 13',()=>{
 const s=Tonj.create();
 assert.deepEqual(s.reserves.map(x=>x.length),[13,13]);
 assert.equal(s.houses.length,8);
 const all=[...s.reserves.flat(),...s.stocks.flat(),...s.houses.flat(),...s.wastes.flat(),...s.foundations.flat(),...s.exposed.filter(Boolean)];
 assert.equal(all.length,104);
 assert.equal(new Set(all.map(c=>c.id)).size,104);
});
test('Jawaker Mahbooseh and Shesh Besh: 15 pieces each, conserved on starting board',()=>{
 for(const variant of ['mahbooseh','shesh']){
   const s=Backgammon.create({variant});
   assert.equal(s.points.length,24);
   for(const p of [0,1])assert.equal(s.points.flat().filter(x=>x===p).length+s.bar[p]+s.off[p],15);
 }
});
