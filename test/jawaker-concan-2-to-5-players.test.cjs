const {test}=require('node:test');
const assert=require('node:assert/strict');
const Rummy=require('../src/engines/rummy');
const Cards=require('../src/engines/cards');
const {harness}=require('./harness.cjs');
const card=id=>Cards.deck().find(c=>c.id===id);

test('Concan individual mode supports every official player count 2, 3, 4, and 5',()=>{
 for(const players of [2,3,4,5]){
  const s=Rummy.create({variant:'concan',players,openingThreshold:71});
  assert.equal(s.players,players);
  assert.equal(s.hands.length,players);
  assert.equal(s.scores.length,players);
  assert.equal(s.turn,0,'human starts with the extra card');
  assert.equal(s.dealer,players-1);
  assert.deepEqual(s.hands.map(h=>h.length).sort((a,b)=>a-b),[...Array(players-1).fill(14),15]);
  const all=[...s.hands.flat(),...s.stock,...s.discard];
  assert.equal(all.length,106);
  assert.equal(new Set(all.map(c=>c.id)).size,106);
  assert.equal(s.threshold,71);
  for(let p=0;p<players;p++){
   s.phase='discardFirst';
   Rummy.discard(s,p,s.hands[p].at(-1).id);
   assert.equal(s.turn,(p+1)%players);
  }
  assert.equal(s.turn,0);
  for(let round=2;round<=5;round++){
   s.phase='roundEnd';
   const prev=s.dealer;
   Rummy.next(s);
   assert.equal(s.dealer,(prev+1)%players);
   assert.equal(s.round,round);
   assert.equal(s.threshold,71);
   assert.equal(s.hands.length,players);
   assert.deepEqual(s.hands.map(h=>h.length).sort((a,b)=>a-b),[...Array(players-1).fill(14),15]);
  }
 }
});

test('Concan rejects invalid player counts without changing other Rummy variants',()=>{
 for(const players of [0,1,6,-1,2.5,'3'])assert.throws(()=>Rummy.create({variant:'concan',players}),/بين ٢ و٥/);
 assert.equal(Rummy.create({variant:'concan',players:null}).hands.length,4);
 assert.equal(Rummy.create({variant:'hand'}).hands.length,4);
 assert.equal(Rummy.create({variant:'banakil'}).hands.length,4);
});

test('Concan end-of-match scoring accounts for 2, 3, and 5 players',()=>{
 for(const players of [2,3,5]){
  const s=Rummy.create({variant:'concan',players});
  s.round=5;s.phase='meld';s.hands[0]=[];
  for(let p=1;p<players;p++)s.hands[p]=[card('S2')];
  Rummy.finish(s,0);
  assert.equal(s.phase,'over');
  assert.deepEqual(s.scores,[-30,...Array(players-1).fill(100)]);
  assert.deepEqual(s.winners,[0]);
  assert.equal(s.draw,false);

  const tied=Rummy.create({variant:'concan',players});
  tied.round=5;
  Rummy.finish(tied,null);
  assert.equal(tied.phase,'over');
  assert.equal(tied.draw,true);
  assert.deepEqual(tied.winners,Array.from({length:players},(_,p)=>p));
 }
});

test('Concan UI switching seats and threshold retains choices on restart and reload',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="concan"]');
 assert.equal(h.state().hands.length,4);
 h.click('[data-concan-players="2"]');
 assert.equal(h.document.querySelector('dialog').open,true);
 const before=h.state();
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),before);
 h.click('[data-concan-players="2"]');
 h.click('[data-new-concan-players="2"]');
 assert.equal(h.state().hands.length,2);
 h.click('[data-concan-mode="71"]');
 h.click('[data-new-concan-mode="71"]');
 assert.equal(h.state().hands.length,2);
 assert.equal(h.state().threshold,71);
 h.click('[data-action="restart"]');
 h.click('[data-new-game="concan"]');
 assert.equal(h.state().hands.length,2);
 assert.equal(h.state().threshold,71);
 h.click('[data-concan-players="5"]');
 h.click('[data-new-concan-players="5"]');
 assert.equal(h.state().hands.length,5);
 assert.equal(h.state().threshold,71);
 assert.equal(h.document.querySelector('[data-concan-players="5"]').disabled,true);
 const restored=harness(h.storage);
 restored.click('[data-action="resume"]');
 assert.deepEqual(restored.state(),h.state());
 assert.deepEqual(h.errors,[]);
 assert.deepEqual(restored.errors,[]);
});

test('Concan UI records a win, not a draw, for a four-way tie among five players',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="concan"]');
 h.click('[data-concan-players="5"]');
 h.click('[data-new-concan-players="5"]');
 h.eval(`{
  const s=active.state;
  s.round=5;
  s.scores=[30,-100,-100,-100,0];
  s.hands[0]=[];
  Rummy.finish(s,0);
  after();
 }`);
 const s=h.state();
 assert.deepEqual(s.winners,[0,1,2,3]);
 assert.equal(s.draw,false);
 const record=JSON.parse(h.storage.get('fattet-l3bet-v1')).records.at(-1);
 assert.equal(record.won,true);
 assert.equal(record.draw,false);
 assert.deepEqual(h.errors,[]);
});
