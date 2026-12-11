'use strict';
/**
 * Jawaker-public-rules golden oracles: Games 01, 02, 03, 04.
 * These expected values are INDEPENDENT of production score functions.
 *
 * Original published rule sources:
 * 01 https://blog.jawaker.com/tarneeb-rules/
 * 02 https://blog.jawaker.com/tarneeb-syrian41-rules/
 * 03 https://blog.jawaker.com/tarneeb400-rules/
 * 04 https://blog.jawaker.com/trix-complex-rules/
 * These pages are external rules, not a license to copy Jawaker's code/assets.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Cards=require('../src/engines/cards.js');
const Tarneeb=require('../src/engines/tarneeb.js');
const Individual=require('../src/engines/individual.js');
const Trix=require('../src/engines/trix.js');

const rand=()=>0.34219;
function sameCards(hands){
 assert.equal(hands.length,4);
 assert.deepEqual(hands.map(h=>h.length),[13,13,13,13]);
 const ids=hands.flat().map(c=>c.id);
 assert.equal(new Set(ids).size,52);
 assert.deepEqual([...ids].sort(),Cards.deck().map(c=>c.id).sort());
}
test('J01 J02 J03 J04: original 52-card deal and first-kingdom seven of hearts',()=>{
 const t=Tarneeb.create({dealer:1,rand});
 assert.equal(t.dealer,1);
 assert.equal(t.turn,2);
 sameCards(t.hands);
 for(const variant of ['syrian','400']){
  const s=Individual.create({variant,dealer:1,rand});
  assert.equal(s.dealer,1);
  assert.equal(s.turn,2);
  sameCards(s.hands);
 }
 const s=Trix.create({variant:'trix-complex',complex:true,rand});
 sameCards(s.hands);
 assert.equal(s.king,s.hands.findIndex(h=>h.some(c=>c.id==='H7')));
 assert.equal(s.turn,s.king);
 assert.deepEqual(s.remaining,['complex','sequence']);
});
test('J01: exhaustive independent team scoring oracle for 7..13 bids and 0..13 tricks',()=>{
 let cases=0;
 for(let bidder=0;bidder<=1;bidder++)for(let bid=7;bid<=13;bid++)
 for(let won=0;won<=13;won++){
  const s=Tarneeb.create({target:61,rand});
  s.bidder=bidder;s.bid=bid;
  s.tricks=bidder===0?[won,13-won]:[13-won,won];
  // The 26-point sweep requires one player to take all thirteen tricks.
  // Shared team sweeps are worth 16; set individual counts explicitly.
  if(won===13&&bid===13)s.personalTricks=bidder===0?[13,0,0,0]:[0,13,0,0];
  const expected=[0,0],other=1-bidder;
  if(won>=bid)expected[bidder]=won===13?(bid===13?26:16):won;
  else {
   expected[bidder]=bid===13?-16:-bid;
   expected[other]=(13-won)===13?16:13-won;
  }
  Tarneeb.scoreRound(s);
  assert.deepEqual(s.history[0].delta,expected,
   'bidder='+bidder+', bid='+bid+', won='+won);
  assert.deepEqual(s.scores,expected);
  cases++;
 }
 assert.equal(cases,196);
});
test('J01: auction right of dealer, exclusion after pass and trump choice',()=>{
 const s=Tarneeb.create({dealer:3,rand});
 assert.equal(s.turn,0);
 Tarneeb.bid(s,0,7);Tarneeb.bid(s,1,null);Tarneeb.bid(s,2,8);Tarneeb.bid(s,3,null);
 assert.equal(s.turn,0);
 Tarneeb.bid(s,0,null);
 assert.equal(s.phase,'trump');
 assert.equal(s.turn,2);
 Tarneeb.trump(s,2,'D');
 assert.equal(s.phase,'play');assert.equal(s.trump,'D');
 assert.equal(s.turn,2);
 assert.throws(()=>Tarneeb.play(s,1,s.hands[1][0].id));
});
test('J02: Syrian 41 reveals a card and picks OTHER suit of same colour',()=>{
 const other={H:'D',D:'H',S:'C',C:'S'};
 for(let dealer=0;dealer<4;dealer++){
  const s=Individual.create({variant:'syrian',dealer,rand});
  sameCards(s.hands);
  assert.ok(Cards.suits.includes(s.revealed.s));
  assert.equal(s.trump,other[s.revealed.s]);
  assert.equal(s.turn,(dealer+1)%4);
  assert.ok(s.hands[dealer].some(c=>c.id===s.revealed.id));
 }
});
test('J02: exhaustive Syrian individual bid points for 2..13 and won tricks 0..13',()=>{
 let checked=0;
 for(let p=0;p<4;p++)for(let bid=2;bid<=13;bid++)
 for(let taken=0;taken<=13;taken++){
  const s=Individual.create({variant:'syrian',rand});
  s.bids=[2,2,2,2];s.bids[p]=bid;
  s.tricks=[0,0,0,0];s.tricks[p]=taken;
  Individual.scoreRound(s);
  const expected=taken>=bid?bid:-bid;
  assert.equal(s.history[0].delta[p],expected,
    'seat='+p+', bid='+bid+', tricks='+taken);
  checked++;
 }
 assert.equal(checked,672);
});
test('J02: demand sum below eleven causes a new distribution',()=>{
 const s=Individual.create({variant:'syrian',dealer:3,rand});
 const before=s.round;
 for(let p=0;p<4;p++)Individual.bid(s,p,2,rand);
 assert.equal(s.round,before+1);
 assert.equal(s.redeals,1);
 assert.equal(s.phase,'bid');
 assert.deepEqual(s.bids,[null,null,null,null]);
 sameCards(s.hands);
});
test('J02 J03: reaching 41 is only victory when partner score is POSITIVE',()=>{
 for(const variant of ['syrian','400']){
  for(const partner of [-3,-2,-1]){
   const s=Individual.create({variant,rand});
   s.scores=[40,0,partner,0];
   s.bids=[2,2,2,2];
   s.tricks=[2,2,2,7];
   Individual.scoreRound(s);
   // 400 has the same 2-point bid value as Syrian.
   assert.equal(s.phase,partner+2>0?'over':'roundEnd',
     variant+' with pre-score partner '+partner);
   if(partner+2>0)assert.deepEqual(s.winners,[0,2]);
  }
 }
});
test('J03: fixed heart trump and all publicly published 400 scoring table values',()=>{
 const pre30=[2,3,4,10,12,14,16,27,40,40,40,40];
 const post30=[2,3,4,5,6,14,16,27,40,40,40,40];
 let cases=0;
 for(const current of [0,29,30,39,40,49,50,60]){
  const s=Individual.create({variant:'400',rand});
  s.scores=[current,0,0,0];
  assert.equal(s.trump,'H');
  assert.equal(Individual.minBid(s,0),current>=50?5:current>=40?4:current>=30?3:2);
  assert.equal(Individual.minTotal(s),current>=50?14:current>=40?13:current>=30?12:11);
  for(let n=2;n<=13;n++){
   s.bids[0]=n;
   const expected=(current>=30?post30:pre30)[n-2];
   assert.equal(Individual.points(s,0),expected,
    'preScore='+current+', bid='+n);
   cases++;
  }
 }
 assert.equal(cases,96);
});
test('J03: 400 points awarded/penalized independently from per-player contract outcome',()=>{
 const table=[2,3,4,10,12,14,16,27,40,40,40,40];
 for(let bid=2;bid<=13;bid++)for(let take of [0,bid,13]){
  const s=Individual.create({variant:'400',rand});
  s.bids=[bid,2,2,2];
  s.tricks=[take,13-take,0,0];
  Individual.scoreRound(s);
  assert.equal(s.history[0].delta[0],(take>=bid?1:-1)*table[bid-2]);
 }
});
test('J04: four kingdoms, two contracts, and correct mandatory follow-suit penalty mechanics',()=>{
 const s=Trix.create({variant:'trix-complex',complex:true,partner:false,rand});
 assert.deepEqual(s.remaining,['complex','sequence']);
 Trix.choose(s,s.king,'complex');
 assert.equal(s.phase,'double');
 let owner;
 const willDouble={};
 for(let i=0;i<4;i++){
  const p=s.turn;
  const cards=Trix.eligible(s,p).map(c=>c.id);
  if(cards.includes('H13'))owner=p;
  for(const id of cards)willDouble[id]=p;
  Trix.double(s,p,cards);
  if(i<3){
   assert.deepEqual(s.doubles,{},'closed doubling revealed too soon');
   assert.equal(s.phase,'double');
  }
 }
 assert.ok(Number.isInteger(owner));
 assert.equal(s.phase,'play');
 assert.deepEqual(s.doubles,willDouble);
 assert.deepEqual(s.pendingDoubles,{});
 assert.equal(Object.keys(s.doubles).length,5);
 const invalid=s.hands[(s.turn+1)%4][0].id;
 assert.throws(()=>Trix.play(s,(s.turn+1)%4,invalid),'out-of-turn play must fail');
});
test('J04: sequence starts only at Jack; no player may pass while legal sequence card exists',()=>{
 const s=Trix.create({variant:'trix-complex',complex:true,rand});
 Trix.choose(s,s.king,'sequence');
 const options=Trix.legal(s,s.turn);
 assert.deepEqual(options,s.hands[s.turn].filter(c=>c.r===11).map(c=>c.id));
 if(options.length)assert.throws(()=>Trix.pass(s,s.turn));
 assert.equal(s.phase,'sequence');
});
