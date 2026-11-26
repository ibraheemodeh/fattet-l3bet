const {test}=require('node:test');const assert=require('node:assert/strict');
const Cards=require('../src/engines/cards');const Rummy=require('../src/engines/rummy');
const card=id=>Cards.deck().find(c=>c.id===id);
test('Concan foundation deals 106 distinct cards and one 15-card hand',()=>{
 const s=Rummy.create({variant:'concan'});const cards=[...s.hands.flat(),...s.stock,...s.discard];
 assert.equal(cards.length,106);assert.equal(new Set(cards.map(c=>c.id)).size,106);
 assert.deepEqual(s.hands.map(h=>h.length).sort((a,b)=>a-b),[14,14,14,15]);assert.equal(s.threshold,51);
});
test('Concan initial opening requires a run even when sets exceed 51',()=>{
 const s=Rummy.create({variant:'concan'});s.phase='meld';s.turn=0;
 s.hands[0]=['S11','H11','D11','S12','H12','D12','S2'].map(card);
 assert.equal(Rummy.opening(s,0),null);
 Rummy.stage(s,0,['S11','H11','D11']);Rummy.stage(s,0,['S12','H12','D12']);
 assert.equal(Rummy.choices(s,0).some(c=>c.id==='commit'),false);assert.throws(()=>Rummy.commit(s,0),/تسلسل/);
 Rummy.cancel(s,0);s.hands[0]=['S11','S12','S13','H11','H12','H13','D2'].map(card);
 const groups=Rummy.opening(s,0);assert.ok(groups);groups.forEach(ids=>Rummy.stage(s,0,ids));Rummy.commit(s,0);
 assert.equal(s.opened[0],true);assert.ok(s.melds.some(g=>g.model.type==='run'));
});
