'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engines/individual.js');
const {harness}=require('./harness.cjs');
const key='fattet-l3bet-v1';
function saved(s){return new Map([[key,JSON.stringify({version:1,profile:{name:'QA'},records:[],favorites:[],active:{id:'syrian',key:'test',state:s,recorded:false}})]]);}
test('Game02: valid initial Syrian session survives a reload',()=>{
 const s=E.create({variant:'syrian',dealer:3,rand:()=>.5});
 assert.equal(E.validSaved(s),true);
 const h=harness(saved(s));
 assert.deepEqual(h.state(),s);
 assert.deepEqual(h.errors,[]);
});
test('Game02: duplicate forged card in stored hand is rejected without discarding profile',()=>{
 const s=E.create({variant:'syrian',dealer:3,rand:()=>.5});
 s.hands[1][0]={...s.hands[0][0]};
 assert.equal(E.validSaved(s),false);
 const h=harness(saved(s));
 assert.equal(h.state(),undefined);
 assert.equal(h.eval('data.profile.name'),'QA');
 assert.deepEqual(h.errors,[]);
});
test('Game02: malformed trick ownership and impossible card count are rejected',()=>{
 const s=E.create({variant:'syrian',dealer:3,rand:()=>.5});
 s.phase='play';s.trick=[{p:5,card:s.hands[0].pop()}];
 assert.equal(E.validSaved(s),false);
 s.trick[0].p=0;
 assert.equal(E.validSaved(s),true);
 s.tricks[0]=1;
 assert.equal(E.validSaved(s),false);
});
