'use strict';
// Owner-approved Game 03 (400) void-suit rule.
// If a player cannot follow the led suit, they may choose ANY card, even
// when they hold hearts (the permanent trump suit). The player must still
// follow the led suit whenever they hold at least one card of that suit.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../src/engines/cards.js');
const E=require('../src/engines/individual.js');
const {harness}=require('./harness.cjs');
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const card=(s,r)=>({id:s+r,s,r});
const lead=[{p:3,card:card('S',14)}];

test('400: void in led spades with hearts in hand permits hearts, diamonds and clubs alike',()=>{
 const hand=[card('H',8),card('D',12),card('C',7)];
 assert.deepEqual(C.legal(hand,lead).map(x=>x.id),hand.map(x=>x.id));
 for(const id of hand.map(x=>x.id)){
  const s={phase:'play',variant:'400',turn:0,trick:[{p:3,card:card('S',14)}],hands:[[...hand],[],[],[]],trump:'H',tricks:[0,0,0,0]};
  assert.deepEqual(E.legal(s,0),hand.map(x=>x.id));
  E.play(s,0,id);
  assert.equal(s.trick[1].card.id,id,'player freely chooses '+id);
  assert.equal(s.turn,1);
  assert.equal(s.hands[0].some(x=>x.id===id),false);
 }
});

test('400: follow-suit obligation remains in force even if the player holds hearts',()=>{
 const hand=[card('H',8),card('D',12),card('S',2)];
 const s={phase:'play',variant:'400',turn:0,trick:[{p:3,card:card('S',14)}],hands:[hand,[],[],[]],trump:'H',tricks:[0,0,0,0]};
 assert.deepEqual(E.legal(s,0),['S2']);
 const before=JSON.stringify(s);
 assert.throws(()=>E.play(s,0,'H8'),/اتبع النوع المطلوب/);
 assert.throws(()=>E.play(s,0,'D12'),/اتبع النوع المطلوب/);
 assert.equal(JSON.stringify(s),before,'illegal off-suit throws do not mutate game state');
 E.play(s,0,'S2');
 assert.equal(s.trick[1].card.id,'S2');
});

test('400: genuine 52-card round where human is void can be played and saved with non-trump choice',()=>{
 let sample=null;
 for(let seed=1;seed<=2000&&!sample;seed++){
  const random=rng(seed*991);
  const s=E.create({variant:'400',dealer:2,rand:random});
  const hand=s.hands[0];
  if(!hand.some(c=>c.s==='H')||!hand.some(c=>c.s!=='H'))continue;
  const leadCard=s.hands[3].find(c=>c.s!=='H'&&!hand.some(x=>x.s===c.s));
  if(leadCard)sample={seed,s,leadCard};
 }
 assert.ok(sample,'deterministic genuinely shuffled void-suit round must be found');
 const {seed,s,leadCard}=sample;
 for(let i=0;i<4;i++)E.bid(s,s.turn,3);
 assert.equal(s.phase,'play');
 assert.equal(s.turn,3);
 E.play(s,3,leadCard.id);
 assert.equal(s.turn,0);
 assert.equal(E.validSaved(s),true,'the void-suit fixture is genuine');
 const hearts=s.hands[0].find(c=>c.s==='H');
 const other=s.hands[0].find(c=>c.s!=='H');
 assert.ok(hearts&&other);
 assert.equal(E.legal(s,0).length,s.hands[0].length,'void-suit player can use the entire hand');
 for(const chosen of [hearts,other]){
  const copy=JSON.parse(JSON.stringify(s));
  E.play(copy,0,chosen.id);
  assert.equal(copy.trick.at(-1).card.id,chosen.id,'seed '+seed);
  assert.equal(E.validSaved(copy),true,'valid saved game after choice '+chosen.id);
 }
});

test('400: rendered human hand enables trump and non-trump in the void case',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="400"]');
 h.eval("active.state.phase='play';active.state.turn=0;active.state.bids=[4,4,4,4];active.state.trick=[{p:3,card:{id:'S14',s:'S',r:14}}];active.state.hands[0]=[{id:'H8',s:'H',r:8},{id:'D12',s:'D',r:12}];render()");
 for(const id of ['H8','D12']){
  const el=h.document.querySelector('.hand [data-card="'+id+'"]');
  assert.ok(el,'visible human option '+id);
  assert.equal(el.disabled,false,'not forced to play trump: '+id);
 }
 h.click('.hand [data-card="D12"]');
 assert.equal(h.eval("active.state.trick.at(-1).card.id"),'D12');
 assert.deepEqual(h.errors,[]);
});
