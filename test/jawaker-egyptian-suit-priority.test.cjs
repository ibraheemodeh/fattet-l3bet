const {test}=require('node:test');
const assert=require('node:assert/strict');
const Auction=require('../src/engines/auction');
const highToLow=['C','S','H','D'];
function make(){const s=Auction.create({variant:'egyptian'});s.dakak=[false,false,false,false];s.out=[false,false,false,false];return s;}

test('Jawaker Egyptian Tarneeb: all 12 equal-bid suit comparisons use Clubs > Spades > Hearts > Diamonds',()=>{
 for(const current of highToLow)for(const challenger of highToLow){
  const s=make();
  const opening='bid:7:'+current;
  assert.ok(Auction.choices(s,0).some(x=>x.id===opening),opening);
  Auction.act(s,0,opening);
  const equal='bid:7:'+challenger,offers=Auction.choices(s,s.turn).map(x=>x.id);
  assert.equal(offers.includes(equal),highToLow.indexOf(challenger)<highToLow.indexOf(current),`current=${current}, challenger=${challenger}`);
  assert.equal(offers.includes('bid:8:'+challenger),true);
 }
});

test('Jawaker Egyptian Tarneeb: reject illegal equal bids without changing match state',()=>{
 const s=make();Auction.act(s,0,'bid:7:C');
 const prev=JSON.stringify(s);
 assert.throws(()=>Auction.act(s,s.turn,'bid:7:D'));
 assert.equal(JSON.stringify(s),prev);
 assert.ok(Auction.choices(s,s.turn).some(x=>x.id==='bid:8:D'));
});

test('Jawaker Egyptian Tarneeb: pass does not eliminate bidder from following turns',()=>{
 const s=make();Auction.act(s,0,'bid:7:D');
 const p=s.turn;Auction.act(s,p,'pass');
 assert.equal(s.passes,1);
 Auction.act(s,s.turn,'bid:8:H');
 assert.equal(s.passes,0);
 Auction.act(s,s.turn,'pass');
 Auction.act(s,s.turn,'pass');
 assert.equal(s.turn,p);
 assert.ok(Auction.choices(s,p).some(x=>x.id==='bid:9:D'));
});

test('Jawaker Egyptian Tarneeb: no successful bid and four passes re-deal all 52 cards',()=>{
 const s=make(),round=s.round;
 for(let i=0;i<4;i++)Auction.act(s,s.turn,'pass');
 assert.equal(s.round,round+1);assert.equal(s.phase,'auction');
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
});

test('Jawaker Egyptian Tarneeb: complete score table 7-13 by 0-13 tricks in both teams',()=>{
 for(let bid=7;bid<=13;bid++)for(let tricks=0;tricks<=13;tricks++)for(const bidder of [0,1]){
  const s=make();s.target=999;s.bidder=bidder;s.bid=bid;s.phase='play';s.taken=bidder===0?[tricks,13-tricks,0,0]:[13-tricks,tricks,0,0];s.scores=[0,0];
  // Team trick counts; index 2 and 3 are left empty deliberately.
  const expected=tricks>=bid?[tricks===13?(bid===13?26:16):tricks,0]:[bid===13?-16:-bid,13-tricks===13?16:13-tricks];
  Auction.end(s);
  assert.deepEqual(s.scores,bidder===0?expected:expected.slice().reverse(),`bid ${bid}, tricks ${tricks}, team ${bidder}`);
 }
});


test('Jawaker Egyptian Tarneeb: dakkak and out-of-call restrictions per team',()=>{
 let s=make();s.dakak[0]=true;
 assert.ok(!Auction.choices(s,0).some(x=>x.id==='bid:7:D'));
 assert.ok(Auction.choices(s,0).some(x=>x.id==='bid:8:D'));
 s=make();s.dakak[1]=true;
 assert.ok(!Auction.choices(s,0).some(x=>x.id==='bid:10:C'));
 assert.ok(Auction.choices(s,0).some(x=>x.id==='bid:11:C'));
 assert.ok(!Auction.choices(s,0).some(x=>x.id==='bid:11:D'));
 assert.ok(Auction.choices(s,0).some(x=>x.id==='bid:12:D'));
 s=make();s.out[0]=true;
 assert.ok(!Auction.choices(s,0).some(x=>x.id.startsWith('bid:')));
 assert.ok(Auction.choices(s,0).some(x=>x.id==='pass'));
});

test('Jawaker Egyptian Tarneeb: opponent double is pass plus full scoring multiplier',()=>{
 const s=make();Auction.act(s,0,'bid:7:D');
 assert.ok(Auction.choices(s,1).some(x=>x.id==='double'));
 Auction.act(s,1,'double');assert.equal(s.multiplier,2);assert.equal(s.passes,1);
 Auction.act(s,2,'pass');Auction.act(s,3,'pass');assert.equal(s.phase,'play');
 s.taken=[4,4,2,3];Auction.end(s);
 // Bidder team 0 took six tricks and failed contract seven: -7 and opponent +7, doubled.
 assert.deepEqual(s.scores,[-14,14]);
});
