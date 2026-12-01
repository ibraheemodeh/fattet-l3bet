'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {Snakes}=require('../src/engines/puzzles');
const {harness}=require('./harness.cjs');
const dice=values=>{let i=0;return()=>values[i++%values.length];};
test('Game49 starting order: two-seat dice draw selects the higher throw',()=>{
 const s=Snakes.create({variant:'jawaker-practice',players:2,randomStarter:true,rand:dice([0.15,0.85])});
 assert.equal(s.turn,1);assert.equal(s.startingPlayer,1);
 assert.deepEqual(s.startDiceRounds,[[{p:0,dice:1},{p:1,dice:6}]]);
 assert.equal(s.localTieFallback,false);
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 Snakes.roll(s,1,2);assert.equal(s.turn,0);
});
test('Game49 starting order: tied maximum candidates reroll only against each other',()=>{
 const s=Snakes.create({variant:'jawaker-practice',players:4,randomStarter:true,rand:dice([0.75,0.75,0.2,0.1,0.1,0.9])});
 assert.deepEqual(s.startDiceRounds[0],[{p:0,dice:5},{p:1,dice:5},{p:2,dice:2},{p:3,dice:1}]);
 assert.deepEqual(s.startDiceRounds[1],[{p:0,dice:1},{p:1,dice:6}]);
 assert.equal(s.startingPlayer,1);assert.equal(s.turn,1);
});
test('Game49 starting order: pathological tied random generator cannot hang',()=>{
 const s=Snakes.create({variant:'jawaker-practice',players:4,randomStarter:true,rand:()=>0.5});
 assert.equal(s.startDiceRounds.length,24);
 assert.equal(s.localTieFallback,true);
 assert.equal(s.startingPlayer,0);
 assert.ok(s.startDiceRounds.every(round=>round.length===4&&round.every(x=>x.dice===4)));
});
test('Game49 classic and existing no-draw practice remain unchanged',()=>{
 const classic=Snakes.create();
 const noDraw=Snakes.create({variant:'jawaker-practice',players:2});
 assert.equal(classic.turn,0);assert.equal(noDraw.turn,0);
 assert.equal(classic.startDiceRounds,undefined);
 assert.equal(noDraw.startDiceRounds,undefined);
});
test('Game49 real DOM: draw confirmation, cancel, saved dice and active first turn',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="snakes"]');
 h.click('[data-action="snakes-mode"]');
 const before=h.state();
 h.click('[data-action="snakes-start-draw"]');
 assert.equal(h.document.querySelector('dialog').open,true);
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),before);
 h.click('[data-action="snakes-start-draw"]');
 h.click('[data-action="snakes-confirm-start-draw"]');
 const after=h.state();
 assert.equal(after.variant,'jawaker-practice');
 assert.equal(after.startDiceRounds.length>=1,true);
 assert.equal(after.turn,after.startingPlayer);
 assert.ok(after.turn>=0&&after.turn<after.positions.length);
 assert.ok(h.document.querySelector('.snake-start-order'));
 const restart=harness(h.storage);
 restart.click('[data-action="resume"]');
 assert.deepEqual(restart.state(),after);
 assert.deepEqual(h.errors,[]);
 assert.deepEqual(restart.errors,[]);
});
