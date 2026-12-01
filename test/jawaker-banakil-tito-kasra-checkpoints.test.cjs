const {test}=require('node:test'),assert=require('node:assert/strict');
const Rummy=require('../src/engines/rummy');
const Baloot=require('../src/engines/baloot');
const Trix=require('../src/engines/trix');

test('Jawaker Banakil: 106 cards, four partners with 18/19 cards, eight twos as wild',()=>{
 const s=Rummy.create({variant:'banakil'});
 assert.equal(s.partner,true);
 assert.deepEqual(s.hands.map(h=>h.length).sort((a,b)=>a-b),[18,18,18,19]);
 const all=[...s.hands.flat(),...s.stock,...s.discard];
 assert.equal(all.length,106);
 assert.equal(new Set(all.map(c=>c.id)).size,106);
 assert.equal(all.filter(c=>c.r===2).length,8);
 assert.equal(all.filter(c=>c.joker).length,2);
 assert.equal(s.phase,'discardFirst');
});

test('Jawaker Tito: 32 cards, 8 each after purchase, special 9 and Jack projects',()=>{
 const s=Baloot.create({variant:'tito'});
 const all=[...s.hands.flat(),s.offer,...s.stock];
 assert.equal(all.length,32);
 assert.equal(new Set(all.map(c=>c.id)).size,32);
 const sample=(rank)=>[...['S','H','D','C']].map(suit=>({id:suit+rank,s:suit,r:rank}));
 const nine=Baloot.projectOptions({hands:[sample(9),[],[],[]],mode:'tito',variant:'tito',buyer:0},0);
 const jacks=Baloot.projectOptions({hands:[sample(11),[],[],[]],mode:'tito',variant:'tito',buyer:0},0);
 const partner=Baloot.projectOptions({hands:[[],[],sample(11),[]],mode:'tito',variant:'tito',buyer:0},2);
 const opponent=Baloot.projectOptions({hands:[[],sample(9),[],[]],mode:'tito',variant:'tito',buyer:0},1);
 assert.ok(nine.some(p=>p.points===50));
 assert.ok(jacks.some(p=>p.points===60));
 assert.ok(partner.some(p=>p.points===60),'buyer partner may declare the 600 project');
 assert.ok(!opponent.some(p=>[50,60].includes(p.points)),'non-buying team cannot declare Tito 500/600');
 for(const [n,expected] of [[120,24],[123,24],[124,25],[125,26],[129,26],[258,52]])assert.equal(Baloot.rounded({mode:'tito'},n),expected);
});

test('Jawaker Kasra: four kingdoms with Complex, Tarneeb, last two tricks and Trix',()=>{
 for(const variant of ['kasra','kasra-partner']){
  const s=Trix.create({variant,partner:variant.includes('partner')});
  assert.equal(s.remaining.length,4);
  assert.deepEqual(s.remaining,['complex','tarneeb','lasttwo','sequence']);
  assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
  assert.equal(s.king,s.hands.findIndex(h=>h.some(c=>c.id==='H7')));
  assert.equal(s.partner,variant.includes('partner'));
 }
});
