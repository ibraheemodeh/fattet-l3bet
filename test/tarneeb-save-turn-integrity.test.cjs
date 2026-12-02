'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Tarneeb=require('../src/engines/tarneeb.js');

const random=()=>0.42;
function kabootAuction(){
 const s=Tarneeb.create({dealer:3,rand:random});
 Tarneeb.bid(s,0,13);
 assert.equal(s.phase,'trump');
 assert.equal(s.bidder,0);
 return s;
}

test('Tarneeb saved trump phase only permits the winning bidder to choose trump',()=>{
 const s=kabootAuction();
 assert.equal(Tarneeb.validSaved(JSON.parse(JSON.stringify(s))),true);
 s.turn=1;
 assert.equal(Tarneeb.validSaved(s),false,
  'a restored auction cannot silently transfer trump choice to a different seat');
});

test('Tarneeb saved opening lead belongs to the winning bidder; later moves remain valid',()=>{
 const s=kabootAuction();
 Tarneeb.trump(s,0,'S');
 assert.equal(s.phase,'play');
 assert.equal(s.turn,0);
 assert.equal(Tarneeb.validSaved(JSON.parse(JSON.stringify(s))),true);
 s.turn=2;
 assert.equal(Tarneeb.validSaved(s),false,
  'a corrupted initial turn must not give another player the opening lead');
 s.turn=0;
 const first=Tarneeb.legal(s,0)[0];
 assert.ok(first);
 Tarneeb.play(s,0,first);
 assert.equal(s.turn,1);
 assert.equal(Tarneeb.validSaved(JSON.parse(JSON.stringify(s))),true,
  'the legitimate next player must still be accepted after the opening card');
});

test('Tarneeb rejects impossible auction-phase saved trump and contract state',()=>{
 const s=Tarneeb.create({dealer:3,rand:random});
 assert.equal(Tarneeb.validSaved(s),true);
 s.trump='S';
 assert.equal(Tarneeb.validSaved(s),false,
  'no trump suit may be selected before the auction has a winner');
 s.trump=null;
 s.bid=7;
 assert.equal(Tarneeb.validSaved(s),false,
  'an opening auction cannot have a raised bid without a bidder');
 s.bid=6;
 s.bidder=0;
 assert.equal(Tarneeb.validSaved(s),false,
  'a bidder must not exist before a bid above six');
});

test('Tarneeb saved auction cannot reassign turn or winning bid to a passed player',()=>{
 const s=Tarneeb.create({dealer:3,rand:random});
 Tarneeb.bid(s,0,7);
 Tarneeb.bid(s,1,null);
 assert.equal(s.turn,2);
 assert.equal(Tarneeb.validSaved(JSON.parse(JSON.stringify(s))),true);
 s.turn=1;
 assert.equal(Tarneeb.validSaved(s),false,
  'a player who passed cannot act again in the same auction');
 s.turn=2;
 s.bidder=1;
 assert.equal(Tarneeb.validSaved(s),false,
  'winning bidder cannot also be recorded as having passed');
 s.bidder=0;
 s.auction[0].p=3;
 assert.equal(Tarneeb.validSaved(s),false,
  'winning bidder must equal the seat of the latest raised bid');
});
