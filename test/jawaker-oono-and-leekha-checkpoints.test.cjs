const {test}=require('node:test'),assert=require('node:assert/strict');
const Oono=require('../src/engines/oono');
const Penalties=require('../src/engines/penalties');

test('Jawaker OONO: 108 unique cards, seven per player, remaining draw and fire piles',()=>{
 const s=Oono.create({variant:'oono'});
 assert.deepEqual(s.hands.map(h=>h.length),[7,7,7,7]);
 assert.equal(s.discard.length,1);
 assert.equal(s.stock.length,79);
 const all=[...s.hands.flat(),...s.stock,...s.discard];
 assert.equal(all.length,108);
 assert.equal(new Set(all.map(c=>c.id)).size,108);
 assert.equal(s.phase,'play');
});

test('Jawaker Leekha: 52 cards, 13 per player and mandatory exchange of three cards',()=>{
 const s=Penalties.create({variant:'leekha'});
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
 assert.equal(s.phase,'exchange');
 const p=s.turn;
 assert.throws(()=>Penalties.exchange(s,p,s.hands[p].slice(0,2).map(c=>c.id)));
 Penalties.exchange(s,p,s.hands[p].slice(0,3).map(c=>c.id));
 assert.equal(s.exchanges[p].length,3);
});


test('Jawaker OONO Plus: +4 can stack on +2, +2 cannot stack on +4, moves are transactional',()=>{
 const s=Oono.create({variant:'oono-plus'});
 s.hands[0]=[{id:'red2',value:'draw2',color:'red'},{id:'wild4',value:'draw4',color:'wild'},{id:'green9',value:'9',color:'green'}];
 s.discard=[{id:'prior2',value:'draw2',color:'blue'}];s.color='blue';s.debt=2;s.turn=0;
 assert.deepEqual(Oono.legal(s,0),['red2','wild4']);
 const before=JSON.stringify(s);assert.throws(()=>Oono.play(s,0,'green9'));
 assert.equal(JSON.stringify(s),before);
 Oono.play(s,0,'wild4','red');assert.equal(s.debt,6);assert.equal(s.turn,1);
 s.turn=0;s.hands[0]=[{id:'wild4b',value:'draw4',color:'wild'},{id:'red2b',value:'draw2',color:'red'}];
 s.discard=[{id:'prior4',value:'draw4',color:'wild'}];s.color='blue';s.debt=4;
 assert.deepEqual(Oono.legal(s,0),['wild4b']);
});
