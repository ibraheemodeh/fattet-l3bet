'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Tarneeb=require('../src/engines/tarneeb');

const clone=state=>structuredClone(state);

function startRound(){
 const state=Tarneeb.create({dealer:3,rand:()=>0.42});
 Tarneeb.bid(state,0,13);
 Tarneeb.trump(state,0,'S');
 assert.equal(Tarneeb.validSaved(state),true);
 return state;
}

function finishTrick(state){
 for(let i=0;i<4;i++){
  assert.equal(state.phase,'play');
  Tarneeb.play(state,state.turn,Tarneeb.legal(state)[0]);
 }
 assert.equal(state.phase,'collect');
 assert.equal(Tarneeb.validSaved(state),true,'four-card trick is a valid save');
 Tarneeb.collect(state);
 assert.equal(Tarneeb.validSaved(state),true,'collected trick is a valid save');
}

test('Tarneeb saved play turn after a collected trick must belong to its winner',()=>{
 const state=startRound();
 finishTrick(state);
 assert.equal(state.phase,'play');
 assert.equal(state.lastTrick.length,4);
 const forged=clone(state);
 forged.turn=(state.turn+1)%4;
 assert.equal(Tarneeb.validSaved(forged),false,
  'a forged next-turn seat must not be restored');
 assert.equal(Tarneeb.validSaved(state),true,
  'winner-led normal continuation must remain loadable');
});

test('Tarneeb saved next trick must preserve both previous winner and valid provenance',()=>{
 const state=startRound();
 finishTrick(state);
 const originalLeader=state.turn;
 Tarneeb.play(state,state.turn,Tarneeb.legal(state)[0]);
 assert.equal(Tarneeb.validSaved(state),true,'legitimate in-progress trick must load');
 const forged=clone(state);
 const wrongLeader=(originalLeader+1)%4;
 // Forge a self-consistent next trick: move one real card from the wrong
 // seat, return the original led card, and update turn accordingly.
 // The pre-fix validator accepted this because hand sizes, card uniqueness
 // and trick seat order were all internally consistent.
 const replacement=forged.hands[wrongLeader].shift();
 forged.hands[originalLeader].push(forged.trick[0].card);
 forged.trick[0]={p:wrongLeader,card:replacement};
 forged.turn=(wrongLeader+1)%4;
 assert.equal(Tarneeb.validSaved(forged),false,
  'the last trick winner, not an arbitrary seat, must lead');
});

test('Tarneeb cannot erase the last completed trick and forge an opening turn',()=>{
 const state=startRound();
 finishTrick(state);
 const forged=clone(state);
 forged.lastTrick=[];
 forged.turn=(state.turn+1)%4;
 assert.equal(Tarneeb.validSaved(forged),false,
  'a played round must retain its previous four-card trick evidence');
 // The guard must not block a second legitimate collected trick.
 finishTrick(state);
 assert.equal(state.tricks[0]+state.tricks[1],2);
 assert.equal(Tarneeb.validSaved(state),true);
});


test('Tarneeb restored last trick cannot reuse a card still in a hand',()=>{
 const Cards=require('../src/engines/cards.js');
 const state=startRound();
 finishTrick(state);
 const expectedWinner=state.turn;
 let forged=null;
 for(let i=0;i<4&&!forged;i++){
  for(const card of state.hands.flat()){
   const trial=clone(state.lastTrick);
   trial[i].card=card;
   if(Cards.winner(trial,state.trump)===expectedWinner){
    forged=clone(state);
    forged.lastTrick[i].card=clone(card);
    break;
   }
  }
 }
 assert.ok(forged,'must find a duplicated saved card without changing the trick winner');
 assert.equal(Cards.winner(forged.lastTrick,forged.trump),expectedWinner);
 assert.equal(Tarneeb.validSaved(forged),false,
  'a previous trick card cannot also remain available in a live hand');
 assert.equal(Tarneeb.validSaved(state),true,
  'the legitimate previous trick remains restorable');
});

test('Tarneeb restored last trick must retain clockwise seat order',()=>{
 const Cards=require('../src/engines/cards.js');
 const state=startRound();
 finishTrick(state);
 const losers=state.lastTrick.map((entry,index)=>({p:entry.p,index}))
  .filter(entry=>entry.p!==state.turn);
 assert.equal(losers.length,3);
 const forged=clone(state);
 forged.lastTrick[losers[0].index].p=losers[1].p;
 assert.equal(Cards.winner(forged.lastTrick,forged.trump),state.turn,
  'the corrupted seat order must preserve the original winner');
 assert.equal(Tarneeb.validSaved(forged),false,
  'a valid winner cannot excuse repeated or out-of-turn seats');
 assert.equal(Tarneeb.validSaved(state),true);
});


test('Tarneeb restored last trick cannot contain the same card twice',()=>{
 const state=startRound();
 finishTrick(state);
 const forged=clone(state);
 forged.lastTrick[1].card=clone(forged.lastTrick[0].card);
 assert.equal(Tarneeb.validSaved(forged),false,
  'duplicate cards in a completed trick cannot be accepted on restore');
 assert.equal(Tarneeb.validSaved(state),true,
  'legitimate completed trick must remain restorable');
});


test('Tarneeb restore rejects off-suit cards played while following suit was possible',()=>{
 const Cards=require('../src/engines/cards.js');
 const state=startRound(); // deterministic deal: seat 1 retains clubs and hearts
 assert.ok(state.hands[0].some(c=>c.id==='C12'));
 assert.ok(state.hands[1].some(c=>c.id==='C3'));
 assert.ok(state.hands[1].some(c=>c.id==='H11'));
 Tarneeb.play(state,0,'C12');
 Tarneeb.play(state,1,'C3');
 assert.equal(Tarneeb.validSaved(state),true,'legal mid-trick save is accepted');

 function forgeOffSuit(clean){
  const forged=clone(clean);
  const played=forged.trick[1].card;
  const index=forged.hands[1].findIndex(c=>c.id==='H11');
  assert.ok(index>=0);
  forged.trick[1].card=forged.hands[1][index];
  forged.hands[1][index]=played;
  assert.ok(forged.hands[1].some(c=>c.s==='C'),
   'the seat still has the leading suit, so the saved off-suit play is illegal');
  return forged;
 }

 const wrongMidTrick=forgeOffSuit(state);
 assert.equal(Tarneeb.validSaved(wrongMidTrick),false,
  'restoration must reject an impossible off-suit play during a trick');

 Tarneeb.play(state,2,Tarneeb.legal(state)[0]);
 Tarneeb.play(state,3,Tarneeb.legal(state)[0]);
 assert.equal(state.phase,'collect');
 assert.equal(Tarneeb.validSaved(state),true,'legitimate collect phase remains valid');
 const wrongCollect=forgeOffSuit(state);
 assert.equal(Cards.winner(wrongCollect.trick,wrongCollect.trump),state.turn,
  'forgery keeps the trick winner unchanged, isolating the follow-suit rule');
 assert.equal(Tarneeb.validSaved(wrongCollect),false,
  'restoration must reject an off-suit violation even during collection');
});


test('Tarneeb restored opening card must be led by the contract bidder',()=>{
 const state=startRound();
 const forged=clone(state);
 const wrongCard=forged.hands[1].shift();
 forged.trick=[{p:1,card:wrongCard}];
 forged.turn=2;
 assert.equal(forged.bidder,0);
 assert.equal(Tarneeb.validSaved(forged),false,
  'valid turn and card counts cannot excuse a non-bidder opening the first trick');
 Tarneeb.play(state,0,Tarneeb.legal(state)[0]);
 assert.equal(Tarneeb.validSaved(state),true,
  'the real bidder-led first card must still be restorable');
});

test('Tarneeb restored first completed trick cannot forge an opening leader',()=>{
 const Cards=require('../src/engines/cards.js');
 const state=Tarneeb.create({dealer:3,rand:()=>0.01});
 Tarneeb.bid(state,0,13);
 Tarneeb.trump(state,0,'S');
 for(let i=0;i<4;i++)Tarneeb.play(state,state.turn,Tarneeb.legal(state)[0]);
 assert.equal(state.phase,'collect');
 assert.equal(Tarneeb.validSaved(state),true);
 const forged=clone(state);
 forged.trick=[forged.trick[3],...forged.trick.slice(0,3)];
 forged.turn=Cards.winner(forged.trick,forged.trump);
 forged.tricks=[0,0];
 forged.tricks[forged.turn%2]=1;
 forged.personalTricks=[0,0,0,0];
 forged.personalTricks[forged.turn]=1;
 assert.notEqual(forged.trick[0].p,forged.bidder);
 assert.equal(Tarneeb.validSaved(forged),false,
  'a clockwise full trick with consistent winner cannot change its first leader');
});
