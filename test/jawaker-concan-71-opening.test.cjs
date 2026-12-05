const {test}=require('node:test');
const assert=require('node:assert/strict');
const Rummy=require('../src/engines/rummy');
const Cards=require('../src/engines/cards');
const card=id=>Cards.deck().find(c=>c.id===id);

test('Concan 71 is an opt-in rule; ordinary Concan remains 51',()=>{
 const normal=Rummy.create({variant:'concan'});
 const enhanced=Rummy.create({variant:'concan',openingThreshold:71});
 assert.equal(normal.threshold,51);
 assert.equal(enhanced.threshold,71);
 assert.equal(enhanced.openingThreshold,71);
 assert.throws(()=>Rummy.create({variant:'concan',openingThreshold:70}),/٥١ أو ٧١/);
});

test('Concan 71 rejects a 60-point initial run opening; normal Concan accepts it',()=>{
 for(const threshold of [51,71]){
  const s=Rummy.create({variant:'concan',openingThreshold:threshold});
  s.phase='meld';s.turn=0;
  s.hands[0]=['S11','S12','S13','H11','H12','H13','D2'].map(card);
  Rummy.stage(s,0,['S11','S12','S13']);
  Rummy.stage(s,0,['H11','H12','H13']);
  assert.equal(s.pending.reduce((n,g)=>n+g.model.value,0),60);
  if(threshold===71){
   assert.equal(Rummy.choices(s,0).some(x=>x.id==='commit'),false);
   assert.throws(()=>Rummy.commit(s,0),/(?:71|٧١)/);
   assert.equal(s.opened[0],false);
   Rummy.cancel(s,0);
   assert.equal(s.hands[0].length,7);
  }else{
   assert.equal(Rummy.choices(s,0).some(x=>x.id==='commit'),true);
   Rummy.commit(s,0);
   assert.equal(s.opened[0],true);
  }
 }
});

test('Concan 71 setting survives each subsequent round and JSON persistence',()=>{
 const s=Rummy.create({variant:'concan',openingThreshold:71});
 for(let round=2;round<=5;round++){
  s.phase='roundEnd';
  Rummy.next(s);
  assert.equal(s.round,round);
  assert.equal(s.threshold,71);
  assert.equal(s.openingThreshold,71);
  const stored=JSON.parse(JSON.stringify(s));
  assert.equal(stored.threshold,71);
  assert.equal(stored.openingThreshold,71);
 }
});
