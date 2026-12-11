const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../src/engines/cards');
const {Oldmaid}=require('../src/engines/table');
test('old maid deals 49 cards, with only the heart king',()=>{
 const shuffle=C.shuffle;let deck;
 try { C.shuffle=(cards)=>{deck=[...cards];return cards};Oldmaid.create(); } finally {C.shuffle=shuffle;}
 assert.equal(deck.length,49);assert.deepEqual(deck.filter(c=>c.r===13).map(c=>c.id),['H13']);
});
test('old maid completes five rounds and awards placement points',()=>{
 for(let run=0;run<30;run++){
  const s=Oldmaid.create();let steps=0;
  while(s.phase!=='over'&&steps++<10000){if(s.phase==='roundEnd')Oldmaid.next(s);else Oldmaid.bot(s);}
  assert.equal(s.phase,'over');assert.equal(s.round,5);assert.equal(s.history.length,5);
  for(const h of s.history)assert.deepEqual([...h.delta].sort((a,b)=>a-b),[25,75,150,300]);
  assert.equal(s.hands.flat().length,1);assert.equal(s.hands.flat()[0].id,'H13');
 }
});
test('a saved old-format game can finish without losing its state',()=>{
 const s={kind:'oldmaid',phase:'play',turn:0,source:1,hands:[[{r:5,s:'S',id:'S5'}],[{r:5,s:'H',id:'H5'}],[{r:13,s:'H',id:'H13'}],[]]};
 Oldmaid.draw(s,0,0);assert.equal(s.phase,'roundEnd');assert.equal(s.round,1);assert.equal(s.history.length,1);
});
test('old maid accepts manual pairs or passing and rejects invalid selection without mutation',()=>{
 const s=Oldmaid.create();assert.equal(s.phase,'old-initial');assert.equal(s.hands.flat().length,49);
 s.hands[0]=[{id:'H5',s:'H',r:5},{id:'S5',s:'S',r:5},{id:'C8',s:'C',r:8}];
 const snapshot=JSON.stringify(s);assert.throws(()=>Oldmaid.discard(s,0,['H5']));assert.equal(JSON.stringify(s),snapshot);
 assert.throws(()=>Oldmaid.discard(s,0,['H5','C8']));assert.equal(JSON.stringify(s),snapshot);
 Oldmaid.discard(s,0,['H5','S5']);assert.deepEqual(s.hands[0].map(c=>c.id),['C8']);assert.equal(s.turn,1);
 Oldmaid.discard(s,1,[]);assert.equal(s.turn,2);
});
