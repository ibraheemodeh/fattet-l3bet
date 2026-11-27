'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Tarneeb=require('../src/engines/tarneeb');

test('Tarneeb Jawaker: bot bids 7 (13 tricks, Kabbout) when holding every card of a trump suit',()=>{
 const s=Tarneeb.create({dealer:3,rand:()=>0.32});
 s.phase='bid';s.turn=0;s.bid=6;s.bidder=null;s.passed=[];
 s.hands[0]=Array.from({length:13},(_,i)=>({id:'S'+(i+2),s:'S',r:i+2}));
 Tarneeb.bot(s,()=>0.42);
 assert.equal(s.bid,13,'bot must be allowed to bid the highest contract');
 assert.equal(s.bidder,0);
 assert.equal(s.turn,0);
 assert.equal(s.phase,'trump','13 bid should end the auction immediately');
 Tarneeb.bot(s,()=>0.42);
 assert.equal(s.trump,'S');
 assert.equal(s.phase,'play');
});

test('Tarneeb bot retains legal lower bounds and does not skip a stronger existing bid',()=>{
 const s=Tarneeb.create({dealer:3,rand:()=>0.42});
 s.phase='bid';s.turn=0;s.bid=6;s.bidder=null;s.passed=[];
 s.hands[0]=[{id:'H2',s:'H',r:2},{id:'S3',s:'S',r:3},{id:'D4',s:'D',r:4}];
 Tarneeb.bot(s,()=>0.43);
 assert.equal(s.bid,6);assert.deepEqual(s.passed,[0]);
});
