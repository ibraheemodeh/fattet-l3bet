'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Individual = require('../src/engines/individual.js');

function round({scores=[0,0,0,0],bids=[2,2,2,5],tricks=[2,2,2,7]}={}) {
  const s=Individual.create({variant:'syrian',dealer:3,rand:()=>0.5});
  Object.assign(s,{scores:[...scores],bids:[...bids],tricks:[...tricks],phase:'collect'});
  return Individual.scoreRound(s);
}
test('Syrian 41: successful and failed individual bids score independently',()=>{
 const s=round({bids:[3,3,3,3],tricks:[4,2,4,3]});
 assert.deepEqual(s.scores,[3,-3,3,3]);
 assert.equal(s.phase,'roundEnd');
 assert.deepEqual(s.history[0].delta,[3,-3,3,3]);
});
test('Syrian 41: team wins only if one partner reaches 41 and other is positive',()=>{
 // Partner begins -2, receives +2 and finishes exactly zero: cannot qualify.
 const blocked=round({scores:[40,0,-2,0],bids:[2,2,2,5],tricks:[2,2,2,7]});
 assert.equal(blocked.phase,'roundEnd');
 const won=round({scores:[40,0,1,0],bids:[2,2,2,5],tricks:[2,2,2,7]});
 assert.equal(won.phase,'over');
 assert.deepEqual(won.winners,[0,2]);
});
test('Syrian 41: both qualifying teams in same round are recorded as a draw',()=>{
 const s=round({scores:[40,40,1,1],bids:[2,2,2,5],tricks:[2,2,2,7]});
 assert.equal(s.phase,'over');
 assert.equal(s.draw,true);
 assert.deepEqual(s.winners,[0,1,2,3]);
});
test('Syrian 41: bid sum below 11 causes redeal',()=>{
 const s=Individual.create({variant:'syrian',dealer:3,rand:()=>0.5});
 for(let i=0;i<4;i++)Individual.bid(s,s.turn,2,()=>0.5);
 assert.equal(s.phase,'bid');
 assert.equal(s.redeals,1);
 assert.equal(s.round,2);
 assert.deepEqual(s.bids,[null,null,null,null]);
});
test('Syrian 41: reject bids outside 2..13 without mutating auction',()=>{
 const s=Individual.create({variant:'syrian',dealer:3,rand:()=>0.5});
 const before=JSON.stringify(s.bids);
 assert.throws(()=>Individual.bid(s,s.turn,1));
 assert.throws(()=>Individual.bid(s,s.turn,14));
 assert.equal(JSON.stringify(s.bids),before);
});
