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
