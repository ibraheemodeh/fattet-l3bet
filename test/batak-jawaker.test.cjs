const {test}=require('node:test');
const assert=require('node:assert/strict');
const Auction=require('../src/engines/auction');
const card=(s,r)=>({id:s+r,s,r});

test('Batak excludes players who pass and obliges the dealer to take four if all pass',()=>{
 const s=Auction.create({variant:'batak'});
 Auction.act(s,0,'pass');
 Auction.act(s,1,'bid:5:N');
 assert.throws(()=>Auction.act(s,2,'bid:5:N'));
 Auction.act(s,2,'bid:6:N');
 Auction.act(s,3,'pass');
 assert.equal(s.turn,1);
 Auction.act(s,1,'pass');
 assert.equal(s.phase,'trump');
 assert.equal(s.turn,2);
 const forced=Auction.create({variant:'batak'});
 for(let i=0;i<4;i++)Auction.act(forced,forced.turn,'pass');
 assert.equal(forced.turn,forced.dealer);
 assert.equal(forced.bid,4);
});

test('Batak cannot open with unbroken trump while another suit is available',()=>{
 const s=Auction.create({variant:'batak'});
 Object.assign(s,{turn:0,phase:'play',trump:'H'});
 s.hands[0]=[card('H',14),card('S',2)];
 assert.deepEqual(Auction.legal(s),['S2']);
 s.played.push(card('H',3));
 assert.deepEqual(Auction.legal(s),['H14','S2']);
});

test('Batak uses trick points, subtracts missed bids and ends after five rounds',()=>{
 const s=Auction.create({variant:'batak'});
 Object.assign(s,{round:5,bidder:0,bid:6,taken:[5,0,3,5]});
 Auction.end(s);
 assert.deepEqual(s.scores,[-6,-6,3,5]);
 assert.equal(s.phase,'over');
 assert.deepEqual(s.winners,[3]);
});
