'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engines/individual.js');
const C=require('../src/engines/cards.js');
const clone=s=>JSON.parse(JSON.stringify(s));

function auction(seed){
 let n=seed;
 const rand=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
 const s=E.create({variant:'syrian',dealer:3,rand});
 for(let i=0;i<4;i++)E.bid(s,s.turn,3,rand);
 return s;
}

test('Game02: forged first-trick leader is rejected even with consistent winner tally',()=>{
 const s=auction(3);
 for(let i=0;i<4;i++)E.play(s,s.turn,E.legal(s)[0]);
 assert.equal(s.phase,'collect');
 assert.equal(E.validSaved(s),true,'legitimate first trick must survive reload');
 const forged=clone(s);
 for(const x of forged.trick)x.p=(x.p+1)%4;
 const fakeWinner=C.winner(forged.trick,forged.trump);
 forged.tricks=[0,0,0,0];forged.tricks[fakeWinner]=1;forged.turn=fakeWinner;
 assert.notEqual(forged.trick[0].p,(forged.dealer+1)%4);
 assert.equal(E.validSaved(forged),false,'forged first-trick leader survived save guard');
});

test('Game02: saved off-suit play with a remaining lead-suit card is rejected',()=>{
 const s=auction(1),leader=s.turn,following=(leader+1)%4;
 const lead=s.hands[leader].find(c=>s.hands[following].filter(x=>x.s===c.s).length>=2&&s.hands[following].some(x=>x.s!==c.s));
 assert.ok(lead,'seed must provide at least two follow-suit cards');
 E.play(s,leader,lead.id);
 E.play(s,following,E.legal(s)[0]);
 assert.equal(E.validSaved(s),true,'normal follow-suit move should be accepted');
 const forged=clone(s);
 const played=forged.trick[1].card;
 const index=forged.hands[following].findIndex(c=>c.s!==lead.s);
 assert.ok(index>=0);
 forged.trick[1].card=forged.hands[following][index];
 forged.hands[following][index]=played;
 assert.equal(forged.hands[following].some(c=>c.s===lead.s),true);
 assert.equal(E.validSaved(forged),false,'illegal off-suit move survived save guard');
});
