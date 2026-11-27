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
 assert.match(log.textContent,/طلب 1/);
 assert.match(log.textContent,/أنت/);
 assert.deepEqual(h.errors,[]);
});
