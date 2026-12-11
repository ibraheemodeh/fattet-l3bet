'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Scoring=require('../src/engines/tarneeb-scoring.js');
const Tarneeb=require('../src/engines/tarneeb.js');
test('isolated Tarneeb scoring loads before facade in offline HTML',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8');
 const cards=html.indexOf('src="engines/cards.js"');
 const scoring=html.indexOf('src="engines/tarneeb-scoring.js"');
 const engine=html.indexOf('src="engines/tarneeb.js"');
 assert.ok(cards>=0&&scoring>cards&&engine>scoring);
 assert.equal(typeof Tarneeb.scoreRound,'function');
});
test('scoring module exports identical browser global API',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../src/engines/tarneeb-scoring.js'),'utf8');
 const context={};vm.runInNewContext(source,{globalThis:context});
 assert.equal(typeof context.TarneebScoring.scoreRound,'function');
 assert.equal(typeof context.TarneebScoring.fullSweepPoints,'function');
});
test('Tarneeb facade settlement is identical with v4 failed Kaboot',()=>{
 const state=Tarneeb.create({dealer:3,rand:()=>0.42});
 state.bid=13;state.bidder=0;state.trump='S';state.tricks=[12,1];state.personalTricks=[9,1,3,0];
 const separate=structuredClone(state);
 Scoring.scoreRound(separate);Tarneeb.scoreRound(state);
 assert.deepEqual(separate,state);
 assert.deepEqual(state.history[0].delta,[-16,1]);
 assert.equal(state.history[0].scoringRule,'individual-13-v4');
 assert.equal(Scoring.fullSweepPoints({tricks:[13,0],personalTricks:[13,0,0,0]},0),26);
 assert.equal(Scoring.fullSweepPoints({tricks:[13,0],personalTricks:[7,0,6,0]},0),16);
});
