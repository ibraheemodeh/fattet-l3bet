const {test}=require('node:test');
const assert=require('node:assert/strict');
const Auction=require('../src/engines/auction');
const Penalties=require('../src/engines/penalties');

test('Jawaker Batak: 4 players with 13 cards each and bids between 5 and 13',()=>{
 const s=Auction.create({variant:'batak'});
 assert.equal(s.hands.length,4);
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
 const bids=Auction.choices(s,s.turn).filter(x=>x.id.startsWith('bid:')).map(x=>+x.id.split(':')[1]);
 assert.ok(bids.length>0);
 assert.equal(Math.min(...bids),5);assert.equal(Math.max(...bids),13);
});

test('Jawaker Batak: default match lasts five rounds, never ten',()=>{
 let s=Auction.create({variant:'batak'});
 s.bidder=0;s.bid=5;s.trump='S';s.taken=[5,3,3,2];
 s.round=4;Auction.end(s);assert.equal(s.phase,'roundEnd');
 s=Auction.create({variant:'batak'});s.bidder=0;s.bid=5;s.trump='S';s.taken=[5,3,3,2];
 s.round=5;Auction.end(s);assert.equal(s.phase,'over');
 assert.equal(s.winners.includes(0),true);
});

test('Jawaker Kout Bo 4: four players receive nine each from 36 with 2 jokers and no 2-5 or red sixes',()=>{
 const s=Auction.create({variant:'kout4'}),all=s.hands.flat();
 assert.equal(s.count,4);assert.equal(s.partner,true);
 assert.deepEqual(s.hands.map(h=>h.length),[9,9,9,9]);
 assert.equal(all.length,36);assert.equal(new Set(all.map(c=>c.id)).size,36);
 assert.equal(all.filter(c=>c.joker).length,2);
 assert.ok(all.filter(c=>!c.joker).every(c=>c.r>=6&&!(c.r===6&&['H','D'].includes(c.s))));
});

test('Jawaker Kout Bo 6: six players, nine cards each, 52+2 jokers',()=>{
 const s=Auction.create({variant:'kout6'}),all=s.hands.flat();
 assert.equal(s.count,6);assert.equal(s.partner,true);
 assert.deepEqual(s.hands.map(h=>h.length),[9,9,9,9,9,9]);
 assert.equal(all.length,54);assert.equal(new Set(all.map(c=>c.id)).size,54);
 assert.equal(all.filter(c=>c.joker).length,2);
});

test('Jawaker Bint Al Sbeet: four independent players, 13 cards, mandatory pass three then doubling phase',()=>{
 const s=Penalties.create({variant:'bent'});
 assert.equal(s.partner,false);
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 assert.equal(s.phase,'exchange');
 for(let p=0;p<4;p++)Penalties.exchange(s,s.turn,s.hands[s.turn].slice(0,3).map(c=>c.id));
 assert.equal(s.phase,'declare');assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
});

test('Jawaker Estimation: 52 cards with 18 rounds and preset trump in last five',()=>{
 const s=Auction.create({variant:'estimation'});
 assert.equal(s.partner,false);
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 assert.equal(s.phase,'dash');assert.equal(s.fixed,null);
 s.round=13;Auction.next({...s,phase:'roundEnd'});
 const copy={...s,phase:'roundEnd',round:13};
 Auction.next(copy);assert.equal(copy.round,14);
 assert.equal(copy.fixed,'N');
});


test('Jawaker Batak: cannot lead an unbroken trump unless only trump cards remain',()=>{
 const s=Auction.create({variant:'batak'});
 s.phase='play';s.turn=0;s.trump='H';s.trick=[];s.played=[];
 s.hands[0]=[{id:'H14',s:'H',r:14},{id:'S2',s:'S',r:2}];
 assert.deepEqual(Auction.legal(s,0),['S2']);
 const before=JSON.stringify(s);
 assert.throws(()=>Auction.play(s,0,'H14'));
 assert.equal(JSON.stringify(s),before);
 s.played=[{id:'H4',s:'H',r:4}];
 assert.deepEqual(Auction.legal(s,0),['H14','S2']);
 s.played=[];s.hands[0]=[{id:'H14',s:'H',r:14}];
 assert.deepEqual(Auction.legal(s,0),['H14']);
});
