'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Rummy=require('../src/engines/rummy');
const Cards=require('../src/engines/cards');
const card=id=>Cards.deck().find(c=>c.id===id);
const seeded=n=>()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};

test('Concan provisional stock safety: after 3 recycles, fourth exhaustion scores the unfinished round',()=>{
 const s=Rummy.create({variant:'concan',players:2,openingThreshold:71});
 s.phase='draw';s.turn=0;s.stock=[];s.discard=[card('S5'),card('H6')];
 s.stockRecycles=3;s.opened=[true,false];s.hands=[[card('H2'),card('D10')],[card('C3')]];
 const beforeDiscard=s.discard.map(c=>c.id);
 Rummy.draw(s,0,'stock',seeded(4));
 assert.equal(s.phase,'roundEnd');
 assert.equal(s.stockRecycles,3);
 assert.equal(s.round,1);
 assert.deepEqual(s.history.at(-1).delta,[12,100]);
 assert.deepEqual(s.scores,[12,100]);
 assert.equal(s.history.at(-1).winner,null);
 assert.deepEqual(s.discard.map(c=>c.id),beforeDiscard);
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 Rummy.next(s,seeded(5));
 assert.equal(s.round,2);
 assert.equal(s.stockRecycles,0);
 assert.equal(s.threshold,71);
});

test('Concan provisional stock safety: third recycle is allowed and increments counter',()=>{
 const s=Rummy.create({variant:'concan',players:2});
 s.phase='draw';s.turn=0;s.stock=[];
 s.discard=[card('C3'),card('S4'),card('H5')];
 s.stockRecycles=2;
 const stockBefore=s.discard.length;
 Rummy.draw(s,0,'stock',seeded(7));
 assert.equal(s.stockRecycles,3);
 assert.equal(s.phase,'meld');
 assert.equal(s.stock.length,stockBefore-2);
 assert.equal(s.discard.length,1);
 assert.ok(s.hands[0].length>15);
});

test('Concan exhaustion with one discard card ends the round with hand-value penalty for opened players',()=>{
 const s=Rummy.create({variant:'concan',players:3,openingThreshold:51});
 s.phase='draw';s.turn=0;s.stock=[];s.discard=[card('C9')];
 s.opened=[false,true,true];
 s.hands=[[card('S3')],[card('H11'),card('H14')],[card('D9')]];
 Rummy.draw(s,0,'stock',seeded(3));
 assert.equal(s.phase,'roundEnd');
 assert.deepEqual(s.history.at(-1).delta,[100,21,9]);
 assert.equal(s.stockRecycles,0);
});

test('Ordinary Hand shares the documented local-only 3-recycle no-progress safety cap',()=>{
 const s=Rummy.create({variant:'hand'});
 s.phase='draw';s.turn=0;s.stock=[];s.discard=[card('S5'),card('S6'),card('S7')];
 s.stockRecycles=3;
 const before=s.discard.map(c=>c.id);
 Rummy.draw(s,0,'stock',seeded(2));
 assert.equal(s.phase,'roundEnd');
 assert.deepEqual(s.history.at(-1).delta,[0,0,0,0]);
 assert.equal(s.history.at(-1).winner,null);
 assert.deepEqual(s.discard.map(c=>c.id),before);
 assert.equal(s.stockRecycles,3);
});

test('Hand Partnership local no-progress cap completes five rounds, survives save/restart and keeps team score finite',()=>{
 const s=Rummy.create({variant:'hand-partner',rand:seeded(93001)});
 for(let round=1;round<=5;round++){
  s.phase='draw';
  s.turn=(s.dealer+1)%4;
  s.stock=[];
  s.discard=[card('S5'),card('S6'),card('S7')];
  s.stockRecycles=3;
  const prev=[...s.scores];
  const beforeDiscard=s.discard.map(c=>c.id);
  Rummy.draw(s,s.turn,'stock',seeded(round));
  assert.equal(s.history.length,round);
  assert.equal(s.history.at(-1).winner,null);
  assert.deepEqual(s.history.at(-1).delta,[0,0,0,0]);
  assert.deepEqual(s.scores,prev);
  assert.deepEqual(s.discard.map(c=>c.id),beforeDiscard);
  assert.equal(s.phase,round===5?'over':'roundEnd');
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
  if(round<5){Rummy.next(s,seeded(round+50));assert.equal(s.stockRecycles,0);}
 }
 assert.equal(s.round,5);
 assert.deepEqual(s.winners,[0,1,2,3]);
 assert.equal(s.draw,true);
});
test('Hand and Hand Partnership recycle counter advances at each replenishment without discarding the fire top',()=>{
 for(const variant of ['hand','hand-partner']){
  const s=Rummy.create({variant,rand:seeded(94003)});
  s.phase='draw';s.turn=0;s.stock=[];
  s.discard=[card('S5'),card('H6'),card('D7'),card('C8')];
  s.stockRecycles=2;
  const top=s.discard.at(-1).id;
  Rummy.draw(s,0,'stock',seeded(31));
  assert.equal(s.phase,'meld');
  assert.equal(s.stockRecycles,3);
  assert.equal(s.discard.length,1);
  assert.equal(s.discard[0].id,top);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 }
});
