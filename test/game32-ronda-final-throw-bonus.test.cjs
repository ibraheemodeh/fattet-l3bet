'use strict';
/*
 * Jawaker Ronda final dealer throw: https://blog.jawaker.com/ronda-rules/
 * 9a3a Rey: +5 dealer for a final capture with 12.
 * 9a3a AS / no capture: +5 opponent after final dealer throw.
 * No Rey +5 from simply DISCARDING an unplayable 12.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../src/engines/ronda.js');
const card=(s,r)=>({id:s+r,s,r,ronda:true});
function lastThrow(lastRank,tableRank){
 const s=R.create({rand:()=>0.42});
 s.stock=[];s.hands=[[],[card('S',lastRank)]];
 s.table=[card('H',tableRank)];
 s.captured=[[],[]];s.bonus=[0,0];
 s.turn=s.dealer=1;s.chain=null;s.last=null;
 s.lastCapture={p:0,card:card('D',3)};
 return s;
}
function play(s,rank){
 R.play(s,1,'S'+rank);
 assert.equal(s.phase,'over');
 assert.deepEqual(s.scores,s.captured.map((h,p)=>h.length+s.bonus[p]));
 assert.equal(s.moves,1);
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 return s;
}
test('Ronda: final dealer 12 CAPTURE gives +5 dealer on top of Maysa',()=>{
 const s=play(lastThrow(12,12),12);
 assert.equal(s.last.picked.length,2);
 assert.deepEqual(s.bonus,[0,6],'one Maysa plus official Rey five');
});
test('Ronda: final dealer 12 with NO capture awards no Rey points and +5 to opponent',()=>{
 const s=play(lastThrow(12,6),12);
 assert.deepEqual(s.last.picked,[]);
 assert.deepEqual(s.bonus,[5,0],'discarding a king cannot earn an unearned capture bonus');
 assert.equal(s.captured[0].length,2,'leftover table goes to previous capturer');
});
test('Ronda: final dealer AS (1) capture gives +5 opponent, dealer keeps Maysa point',()=>{
 const s=play(lastThrow(1,1),1);
 assert.deepEqual(s.bonus,[5,1]);
 assert.equal(s.captured[1].length,2);
});
test('Ronda: final dealer fails to capture with other rank, opponent still gets +5',()=>{
 const s=play(lastThrow(7,4),7);
 assert.deepEqual(s.last.picked,[]);
 assert.deepEqual(s.bonus,[5,0]);
});
test('Ronda: final dealer captures with non-special rank, no Rey/AS penalty',()=>{
 const s=play(lastThrow(7,7),7);
 assert.deepEqual(s.bonus,[0,1],'only a table sweep Maysa');
});
test('Ronda: final 1 with no capture is still opponent +5 once, not twice',()=>{
 const s=play(lastThrow(1,4),1);
 assert.deepEqual(s.bonus,[5,0]);
});
