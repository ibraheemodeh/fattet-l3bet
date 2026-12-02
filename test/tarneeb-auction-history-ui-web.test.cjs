'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Tarneeb=require('../src/engines/tarneeb');
const {harness}=require('./harness.cjs');

test('Tarneeb records bidding, passing and winning contract in original order without mutating on invalid bid',()=>{
 const s=Tarneeb.create({dealer:3,rand:()=>0.24});
 assert.deepEqual(s.auction,[]);
 Tarneeb.bid(s,0,7);
 Tarneeb.bid(s,1,null);
 const before=JSON.stringify(s);
 assert.throws(()=>Tarneeb.bid(s,1,8),/ليس دورك للمزايدة/);
 assert.equal(JSON.stringify(s),before,'illegal bid altered the auction log');
 Tarneeb.bid(s,2,8);
 Tarneeb.bid(s,3,null);
 Tarneeb.bid(s,0,null);
 assert.equal(s.phase,'trump');
 assert.deepEqual(s.auction,[
  {p:0,bid:7},{p:1,bid:null},{p:2,bid:8},{p:3,bid:null},{p:0,bid:null}
 ]);
 Tarneeb.trump(s,2,'S');
 s.tricks=[9,4];s.scores=[0,0];
 Tarneeb.scoreRound(s);
 assert.deepEqual(s.history.at(-1).auction,s.auction);
 assert.notEqual(s.history.at(-1).auction,s.auction,'history must be a defensive snapshot');
 Tarneeb.next(s,()=>0.54);
 assert.deepEqual(s.auction,[],'bidding log must reset every new round');
 assert.equal(s.history.length,1,'past round log must remain saved');
 assert.deepEqual(s.history[0].auction[0],{p:0,bid:7});
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
});

test('Tarneeb all-pass redeal clears temporary auction and excludes no player from next deal',()=>{
 const s=Tarneeb.create({dealer:3,rand:()=>0.24});
 for(let i=0;i<4;i++)Tarneeb.bid(s,s.turn,null,()=>0.38);
 assert.equal(s.phase,'bid');assert.equal(s.round,2);
 assert.deepEqual(s.auction,[]);
 assert.deepEqual(s.passed,[]);
 assert.deepEqual(s.history,[]);
});

test('Tarneeb HTML bidding history distinguishes bid numbers, passes and player identities',()=>{
 const h=harness();
 h.click('[data-launch="tarneeb"]');
 h.eval("createGame('tarneeb',{randomDealer:false})");
 assert.equal(h.document.querySelectorAll('.tarneeb-auction-log span').length,0);
 h.click('[data-bid="7"]');
 assert.equal(h.state().auction.length,1);
 assert.deepEqual(h.state().auction[0],{p:0,bid:7});
 // Render the same state at a human turn to inspect the log in the actual DOM.
 h.eval("active.state.turn=0; active.state.phase='bid'; active.state.passed=[]; render()");
 const log=h.document.querySelector('.tarneeb-auction-log');
 assert.ok(log);
 assert.match(log.getAttribute('aria-label'),/سجل المزايدة/);
 assert.match(log.textContent,/طلب 7/);
 assert.ok(log.textContent.includes(h.eval('name(0)')),'auction log must use configured player identity');
 assert.deepEqual(h.errors,[]);
});

function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
test('Tarneeb: 150 seeded full matches preserve legal auctions in each scored round',()=>{
 for(const target of [31,41,61])for(let seed=1;seed<=50;seed++){
  const rand=seeded(target*3083+seed*4441);
  let s=Tarneeb.create({target,randomDealer:true,rand}),n=0;
  while(s.phase!=='over'&&n++<30000){
   if(s.phase==='roundEnd')Tarneeb.next(s,rand);
   else Tarneeb.bot(s,rand);
   if(n%119===0)s=JSON.parse(JSON.stringify(s));
  }
  assert.equal(s.phase,'over','match stalled target '+target+' seed '+seed);
  assert.ok(s.history.length);
  for(const h of s.history){
   assert.ok(Array.isArray(h.auction)&&h.auction.length>=1);
   const bids=h.auction.filter(x=>x.bid!==null);
   const passes=new Set(h.auction.filter(x=>x.bid===null).map(x=>x.p));
   assert.ok(bids.length>=1&&bids.every(x=>Number.isInteger(x.bid)&&x.bid>=7&&x.bid<=13));
   for(let i=1;i<bids.length;i++)assert.ok(bids[i].bid>bids[i-1].bid);
   assert.equal(bids.at(-1).p,h.bidder);
   assert.equal(bids.at(-1).bid,h.bid);
   assert.equal(h.auction.filter(x=>x.bid===null).length,passes.size,'no player may pass twice');
   for(const p of passes)assert.ok(!h.auction.some((entry,index)=>
     entry.p===p&&entry.bid!==null&&index>h.auction.findIndex(x=>x.p===p&&x.bid===null)),
     'player bid after passing');
  }
 }
});


test('Tarneeb scored deal IDs may start after an all-pass redeal without losing score history',()=>{
 const s=Tarneeb.create({dealer:3,rand:()=>0.24});
 assert.equal(s.round,1);
 for(let n=0;n<4;n++)Tarneeb.bid(s,s.turn,null,()=>0.37);
 assert.equal(s.round,2,'the unscored all-pass deal must increment the deal identifier');
 assert.deepEqual(s.history,[],'all-pass cannot insert a scored history row');
 Tarneeb.bid(s,s.turn,13);
 assert.equal(s.phase,'trump');
 Tarneeb.trump(s,s.turn,'S');
 const team=s.bidder%2;
 s.tricks=team===0?[13,0]:[0,13];
 s.personalTricks=[0,0,0,0];s.personalTricks[s.bidder]=13;
 Tarneeb.scoreRound(s);
 assert.equal(s.phase,'roundEnd');
 assert.deepEqual(s.history.map(row=>row.round),[2]);
 assert.deepEqual(s.history[0].delta,team===0?[26,0]:[0,26]);
 Tarneeb.next(s,()=>0.6);
 assert.equal(s.round,3);
 Tarneeb.bid(s,s.turn,13);
 Tarneeb.trump(s,s.turn,'H');
 const nextTeam=s.bidder%2;
 s.tricks=nextTeam===0?[13,0]:[0,13];
 s.personalTricks=[0,0,0,0];s.personalTricks[s.bidder]=13;
 Tarneeb.scoreRound(s);
 assert.deepEqual(s.history.map(row=>row.round),[2,3],
  'scored rounds retain strictly increasing dealt-round IDs');
 assert.ok(s.history.every((row,index,all)=>
  Number.isInteger(row.round)&&row.round>0&&
  (!index||row.round>all[index-1].round)));
});
