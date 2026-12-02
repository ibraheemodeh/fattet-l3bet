const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../src/engines/cards');
const Tarneeb=require('../src/engines/tarneeb');
const Trix=require('../src/engines/trix');
const Baloot=require('../src/engines/baloot');
const Hand=require('../src/engines/rummy');
const catalog=require('../src/catalog');
const Ronda=require('../src/engines/ronda');

// Rule checkpoints derived from the public Jawaker rules. These are focused
// independent assertions, NOT a complete proof of 50-game parity.
test('Jawaker Tarneeb: 52 distinct cards, thirteen per player, bid is 7 through 13',()=>{
 const s=Tarneeb.create();
 assert.equal(s.hands.length,4);
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
 assert.throws(()=>Tarneeb.bid(s,s.turn,6));
 assert.throws(()=>Tarneeb.bid(s,s.turn,14));
 Tarneeb.bid(s,s.turn,7);assert.equal(s.bid,7);
 assert.throws(()=>Tarneeb.bid(s,s.turn,7));
});

test('Jawaker Tarneeb: bid winner chooses trump and starts the trick',()=>{
 const s=Tarneeb.create();Tarneeb.bid(s,0,7);
 for(let i=0;i<3;i++)Tarneeb.bid(s,s.turn,null);
 assert.equal(s.phase,'trump');assert.equal(s.turn,0);
 Tarneeb.trump(s,0,'S');assert.equal(s.phase,'play');
 assert.equal(s.turn,0);
 const card=s.hands[0][0].id;Tarneeb.play(s,0,card);
 assert.equal(s.trick[0].card.id,card);
});

test('Jawaker Trix: 7 of hearts selects first kingdom and all players receive 13 cards',()=>{
 const s=Trix.create();assert.equal(s.king,s.hands.findIndex(h=>h.some(c=>c.id==='H7')));
 assert.equal(s.remaining.length,5);assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
});

test('Jawaker Baloot: opening hand has five cards, face-up purchase card, 32 distinct cards',()=>{
 const s=Baloot.create();assert.equal(s.hands.length,4);
 assert.deepEqual(s.hands.map(h=>h.length),[5,5,5,5]);
 assert.ok(s.offer);assert.equal(s.stock.length,11);
 assert.equal(new Set([...s.hands.flat(),s.offer,...s.stock].map(c=>c.id)).size,32);
 assert.deepEqual(new Set([...s.hands.flat(),s.offer,...s.stock].map(c=>c.r)),new Set([7,8,9,10,11,12,13,14]));
});

test('Jawaker Baloot: a round-one suit purchase offers hukm on the shown suit',()=>{
 const s=Baloot.create();const offers=Baloot.choices(s,s.turn);
 const hukm=offers.find(o=>o.id.startsWith('buy:hukm:'));
 assert.ok(hukm);assert.equal(hukm.id,'buy:hukm:'+s.offer.s);
 assert.ok(offers.some(o=>o.id==='buy:sun'));
});

test('Jawaker Hand: one player starts with fifteen and others have fourteen',()=>{
 const s=Hand.create({variant:'hand'});
 assert.deepEqual(s.hands.map(h=>h.length).sort((a,b)=>a-b),[14,14,14,15]);
 const all=[...s.hands.flat(),...s.stock,...s.discard];
 assert.equal(all.length,106);
 assert.equal(new Set(all.map(c=>c.id)).size,106);
 assert.equal(s.threshold,51);assert.equal(s.phase,'discardFirst');
});

test('catalog metadata enumerates 50 different, playable local variants',()=>{
 assert.equal(catalog.length,50);
 assert.equal(new Set(catalog.map(g=>g.id)).size,50);
 assert.ok(catalog.every(g=>g.engine&&g.rules));
});


test('Jawaker Baloot: 100 project K-Q-J-10 is valid in hukm only and five-card 100 is excluded in sun',()=>{
 const hand=[10,11,12,13,14].map(r=>({id:'S'+r,s:'S',r}));
 const hukm={hands:[hand,[],[],[]],mode:'hukm',variant:'baloot'};
 const sun={hands:[hand,[],[],[]],mode:'sun',variant:'baloot'};
 const h=Baloot.projectOptions(hukm,0),n=Baloot.projectOptions(sun,0);
 assert.ok(h.some(p=>p.rank===100&&p.cards.length===4&&p.cards.includes('S10')&&p.cards.includes('S13')));
 assert.ok(h.some(p=>p.rank===100&&p.cards.length===5));
 assert.ok(!n.some(p=>p.rank===100));
});


test('Jawaker Ronda: last dealer 12 must capture for Rey +5; AS capture and ANY miss give rival +5',()=>{
 const example=(rank,tableRank=rank)=>{const s=Ronda.create();s.turn=s.dealer;s.stock=[];s.hands=[[],[]];s.hands[s.dealer]=[{id:'H'+rank,s:'H',r:rank}];s.table=[{id:'C'+tableRank,s:'C',r:tableRank},{id:'D4',s:'D',r:4}];s.captured=[[],[]];s.lastCapture=null;s.last=null;s.chain=null;s.bonus=[0,0];return s;};
 // A 12 must actually capture something: a discarded 12 does not earn Rey.
 let s=example(12);Ronda.play(s,s.dealer,'H12');assert.equal(s.phase,'over');assert.equal(s.last.picked.length,2);assert.equal(s.bonus[s.dealer],5);assert.equal(s.bonus[1-s.dealer],0);
 // A last capture with Ace awards the opponent +5, no Maysa with 4 left on table.
 s=example(1);Ronda.play(s,s.dealer,'H1');assert.equal(s.phase,'over');assert.equal(s.bonus[1-s.dealer],5);assert.equal(s.bonus[s.dealer],0);
 // An ordinary last CAPTURE does not earn either special five-point bonus.
 s=example(5);Ronda.play(s,s.dealer,'H5');assert.equal(s.phase,'over');assert.deepEqual(s.bonus,[0,0]);
 // ANY last dealer throw which fails to capture gives the opponent +5.
 s=example(12,6);Ronda.play(s,s.dealer,'H12');assert.equal(s.phase,'over');assert.deepEqual(s.bonus,[5,0]);
 s=example(5,6);Ronda.play(s,s.dealer,'H5');assert.equal(s.phase,'over');assert.deepEqual(s.bonus,[5,0]);
});

test('Jawaker Tarneeb: score contract success, failed contract, and announced/unannounced sweeps',()=>{
 const sample=(bid,tricks)=>({kind:'tarneeb',phase:'collect',turn:0,bidder:0,bid,target:61,tricks:[tricks,13-tricks],scores:[0,0],history:[],round:1,trump:'S'});
 let x=sample(7,9);Tarneeb.scoreRound(x);assert.deepEqual(x.scores,[9,0]);
 x=sample(9,8);Tarneeb.scoreRound(x);assert.deepEqual(x.scores,[-9,5]);
 x=sample(13,13);x.personalTricks=[13,0,0,0];Tarneeb.scoreRound(x);assert.deepEqual(x.scores,[26,0]);
 x=sample(13,13);x.personalTricks=[7,0,6,0];Tarneeb.scoreRound(x);assert.deepEqual(x.scores,[16,0]);
 x=sample(13,12);Tarneeb.scoreRound(x);assert.deepEqual(x.scores,[-13,1]);
 x=sample(8,13);Tarneeb.scoreRound(x);assert.deepEqual(x.scores,[16,0]);
 x=sample(7,0);Tarneeb.scoreRound(x);assert.deepEqual(x.scores,[-7,16]);
});
