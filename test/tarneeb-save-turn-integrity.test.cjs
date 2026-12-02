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

test('Tarneeb saved auction phase respects immediate kaboot and three-pass closure',()=>{
 // Bidding 13 is terminal for the auction: the winner selects trump at once.
 const kaboot=kabootAuction();
 assert.equal(Tarneeb.validSaved(kaboot),true);
 kaboot.phase='bid';
 assert.equal(Tarneeb.validSaved(kaboot),false,
  'an impossible saved bid phase must not continue after a 13 kaboot');

 // With three passes against a live winning bid, the auction is finished.
 const passed=Tarneeb.create({dealer:3,rand:random});
 Tarneeb.bid(passed,0,7);
 for(const p of [1,2,3])Tarneeb.bid(passed,p,null);
 assert.equal(passed.phase,'trump');
 assert.equal(Tarneeb.validSaved(passed),true);
 passed.phase='bid';
 assert.equal(Tarneeb.validSaved(passed),false,
  'a resolved three-pass auction cannot resume as an open auction');

 // A trump-selection state must have a legitimate raised bid, not six.
 const invalid=Tarneeb.create({dealer:3,rand:random});
 invalid.bidder=0;
 invalid.turn=0;
 invalid.phase='trump';
 assert.equal(Tarneeb.validSaved(invalid),false,
  'trump selection requires a real bid of at least seven');
});

test('Tarneeb saved auction transcript must follow dealer order and stop after kaboot',()=>{
 const clone=s=>JSON.parse(JSON.stringify(s));
 const s=Tarneeb.create({dealer:3,rand:random});
 Tarneeb.bid(s,0,7);
 Tarneeb.bid(s,1,null);
 assert.equal(s.turn,2);
 assert.equal(Tarneeb.validSaved(clone(s)),true);
 const wrongTurn=clone(s);
 wrongTurn.turn=3; // Still an eligible seat, but not the immediate successor.
 assert.equal(Tarneeb.validSaved(wrongTurn),false,
  'an eligible seat cannot play out of sequence after a saved pass');
 const wrongTranscript=clone(s);
 wrongTranscript.auction[1].p=3;
 wrongTranscript.passed=[3];
 assert.equal(Tarneeb.validSaved(wrongTranscript),false,
  'a fabricated seat in the transcript must not be accepted');
 const noLead=clone(s);
 noLead.auction[0].p=2;
 assert.equal(Tarneeb.validSaved(noLead),false,
  'the first recorded bid must come from the dealer successor');

 const kaboot=kabootAuction();
 const extraAfterKaboot=clone(kaboot);
 extraAfterKaboot.auction.push({p:1,bid:null});
 extraAfterKaboot.passed.push(1);
 assert.equal(Tarneeb.validSaved(extraAfterKaboot),false,
  'auction cannot continue after the immediately closing bid of 13');
 const validLaterKaboot=Tarneeb.create({dealer:3,rand:random});
 Tarneeb.bid(validLaterKaboot,0,null);
 Tarneeb.bid(validLaterKaboot,1,7);
 Tarneeb.bid(validLaterKaboot,2,13);
 assert.equal(validLaterKaboot.phase,'trump');
 assert.equal(Tarneeb.validSaved(clone(validLaterKaboot)),true,
  'a legitimate late bid of 13 must still resume at trump selection');
});
