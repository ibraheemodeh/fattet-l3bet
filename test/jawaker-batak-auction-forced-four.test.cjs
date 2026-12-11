const {test}=require('node:test');const assert=require('node:assert/strict');const Auction=require('../src/engines/auction');
test('Jawaker Batak: all four passes force dealer to bid four tricks (not five)',()=>{
 const s=Auction.create({variant:'batak'});const dealer=s.dealer;
 for(let i=0;i<4;i++){assert.ok(Auction.choices(s).some(x=>x.id==='pass'));Auction.act(s,s.turn,'pass');}
 assert.equal(s.phase,'trump');assert.equal(s.bidder,dealer);assert.equal(s.bid,4);
 assert.equal(s.turn,dealer);
 assert.equal(s.auctionPassed.length,4);
 const trump=Auction.choices(s).map(x=>x.id);
 assert.deepEqual(trump.sort(),['trump:C','trump:D','trump:H','trump:S'].sort());
 Auction.act(s,dealer,'trump:S');assert.equal(s.phase,'play');assert.equal(s.trump,'S');
});
test('Jawaker Batak: a passing player cannot re-enter the same auction',()=>{
 const s=Auction.create({variant:'batak',rand:()=>0.99});
 Auction.act(s,0,'pass');
 Auction.act(s,1,'bid:5:N');
 Auction.act(s,2,'bid:6:N');
 Auction.act(s,3,'pass');
 assert.equal(s.turn,0);
 assert.deepEqual(Auction.choices(s,0).map(x=>x.id),['pass']);
 assert.throws(()=>Auction.act(s,0,'bid:7:N'));
 Auction.act(s,0,'pass');assert.equal(s.turn,1);
 assert.ok(Auction.choices(s,1).some(x=>x.id==='bid:7:N'));
});
test('Jawaker Batak: forced dealer bid four scores independently under success or failure',()=>{
 for(const got of [0,3,4,7,13]){
  const s=Auction.create({variant:'batak'});for(let i=0;i<4;i++)Auction.act(s,s.turn,'pass');
  Auction.act(s,s.turn,'trump:S');
  s.taken=[0,0,0,0];s.taken[s.bidder]=got;s.taken[(s.bidder+1)%4]=13-got;
  Auction.end(s);
  const delta=s.history.at(-1).delta;
  assert.equal(delta[s.bidder],got>=4?got:-4,'got='+got);
  assert.equal(s.history.at(-1).bid,4);
 }
});
test('Jawaker Batak: ordinary bid still starts at five and dealer forced bid resets on new deal',()=>{
 const s=Auction.create({variant:'batak'});
 assert.ok(!Auction.choices(s,0).some(x=>x.id==='bid:4:N'));
 for(let i=0;i<4;i++)Auction.act(s,s.turn,'pass');
 Auction.act(s,s.turn,'trump:H');
 s.taken=[4,4,3,2];Auction.end(s);
 Auction.next(s);
 assert.equal(s.auctionPassed.length,0);
 assert.equal(s.bid,0);
 assert.ok(!Auction.choices(s,s.turn).some(x=>x.id==='bid:4:N'));
});
