'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engines/individual.js');
const clone=s=>JSON.parse(JSON.stringify(s));
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);

test('Game02: first collected trick cannot disappear from saved provenance',()=>{
 const rand=rng(9),s=E.create({variant:'syrian',dealer:3,rand});
 for(let i=0;i<4;i++)E.bid(s,s.turn,3,rand);
 for(let i=0;i<4;i++)E.play(s,s.turn,E.legal(s)[0]);
 E.collect(s);
 assert.equal(s.phase,'play');
 assert.equal(s.tricks.reduce((a,b)=>a+b,0),1);
 assert.equal(E.validSaved(s),true,'legitimate first collected trick must restore');
 const forged=clone(s);
 forged.lastTrick=[];
 assert.equal(E.validSaved(forged),false,'first completed trick provenance must not be erasable');
});
