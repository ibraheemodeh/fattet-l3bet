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

test('Tarneeb saved state remains valid through every step of 36 complete seeded matches',()=>{
 const seeded=n=>()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
 const clone=s=>JSON.parse(JSON.stringify(s));
 let total=0,steps=0;
 for(const target of [31,41,61])for(let seed=1;seed<=12;seed++){
  const random=seeded(seed*7919+target);
  const s=Tarneeb.create({target,randomDealer:true,rand:random});
  let actions=0;
  while(s.phase!=='over'&&actions++<15000){
   assert.equal(Tarneeb.validSaved(clone(s)),true,
    'legal saved state was rejected at target='+target+' seed='+seed+
    ' round='+s.round+' phase='+s.phase);
   if(s.phase==='roundEnd')Tarneeb.next(s,random);
   else if(s.phase==='collect')Tarneeb.collect(s);
   else if(s.turn===0&&s.phase==='bid')
    Tarneeb.bid(s,0,s.bid<9?Math.max(7,s.bid+1):null,random);
   else if(s.turn===0&&s.phase==='trump')Tarneeb.trump(s,0,'S');
   else if(s.turn===0&&s.phase==='play')
    Tarneeb.play(s,0,Tarneeb.legal(s,0)[0]);
   else Tarneeb.bot(s,random);
   steps++;
  }
  assert.equal(s.phase,'over','seeded game stalled at target='+target+' seed='+seed);
  assert.equal(Tarneeb.validSaved(clone(s)),true,'terminal save rejected');
  total++;
 }
 assert.equal(total,36);
 assert.ok(steps>1000);
});

test('Tarneeb saved auction rejects an explicitly empty transcript after bidding',()=>{
 const copy=s=>JSON.parse(JSON.stringify(s));
 const fresh=Tarneeb.create({dealer:3,rand:random});
 assert.deepEqual(fresh.auction,[]);
 assert.equal(Tarneeb.validSaved(copy(fresh)),true,
  'a truly untouched auction must remain restorable');
 Tarneeb.bid(fresh,0,7);
 Tarneeb.bid(fresh,1,null);
 assert.equal(Tarneeb.validSaved(copy(fresh)),true);
 const forged=copy(fresh);
 forged.auction=[];
 assert.equal(Tarneeb.validSaved(forged),false,
  'provided empty transcript cannot contradict a recorded bid and pass');
 const legacy=copy(fresh);
 delete legacy.auction;
 assert.equal(Tarneeb.validSaved(legacy),true,
  'absent auction field remains supported for legacy saves');

 const kaboot=kabootAuction();
 assert.equal(Tarneeb.validSaved(copy(kaboot)),true);
 const missingKaboot=copy(kaboot);
 missingKaboot.auction=[];
 assert.equal(Tarneeb.validSaved(missingKaboot),false,
  'an explicit empty transcript cannot explain a winning 13 contract');
});

test('Tarneeb rejects a forged next seat in an untouched saved auction',()=>{
 for(const dealer of [0,1,2,3]){
  const state=Tarneeb.create({dealer,rand:random});
  assert.equal(Tarneeb.validSaved(JSON.parse(JSON.stringify(state))),true);
  const forged=JSON.parse(JSON.stringify(state));
  forged.turn=(dealer+3)%4;
  assert.equal(Tarneeb.validSaved(forged),false,
   'untouched auction must start with dealer successor, dealer='+dealer);
 }
});
