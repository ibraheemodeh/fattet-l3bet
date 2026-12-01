'use strict';
/*
 * Baloot end-of-match coherence for Qahwa (coffee) and Kaboot (eight-trick sweep).
 * Official rule: a coffee round ends the match for the round's winning team;
 * an eight-trick sweep overrides the ordinary round points and awards Kaboot.
 * https://blog.jawaker.com/baloot-rules/
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Baloot=require('../src/engines/baloot');

function finishedRound({mode='sun',buyer=1,projects=[0,40],taken=[8,0],multiplier=5}={}){
 const s=Baloot.create();
 Object.assign(s,{
  variant:'baloot',phase:'collect',mode,trump:mode==='hukm'?'S':null,
  round:1,buyer,turn:0,raw:[152,0],taken:[...taken],
  projects:[...projects],baloot:[0,0],multiplier,
  scores:[0,0],history:[]
 });
 return s;
}

for(const [mode,projects,kabootPoints] of [
 ['sun',[0,40],44],
 ['hukm',[0,20],25]
]){
 test('Baloot: coffee Kaboot in '+mode+' must award match to the team credited the sweep',()=>{
  const s=finishedRound({mode,projects});
  // The losing team's declaration points can exceed the card-strength total.
  // They must not cause the coffee match winner to contradict the Kaboot award.
  assert.ok(projects[1]*(mode==='hukm'?10:5)>162);
  Baloot.end(s);
  assert.deepEqual(s.history[0].delta,[kabootPoints,0]);
  assert.deepEqual(s.scores,[kabootPoints,0]);
  assert.equal(s.phase,'over');
  assert.deepEqual(s.winners,[0,2]);
  assert.equal(s.draw,false);
 });
}

test('Baloot: without Kaboot, coffee retains the independently determined round winner',()=>{
 const s=finishedRound({mode:'sun',taken:[4,4],projects:[0,40]});
 Baloot.end(s);
 assert.equal(s.phase,'over');
 assert.deepEqual(s.history[0].delta,[0,66]);
 assert.deepEqual(s.winners,[1,3]);
 assert.equal(s.draw,false);
});

test('Baloot: a non-coffee Kaboot awards the sweeping team without premature match victory',()=>{
 const s=finishedRound({mode:'sun',multiplier:2,projects:[0,40]});
 Baloot.end(s);
 assert.deepEqual(s.history[0].delta,[88,0]);
 assert.deepEqual(s.scores,[88,0]);
 assert.equal(s.phase,'roundEnd');
 assert.equal(s.winners,undefined);
});

test('Tito: shared Baloot coffee adjudication also honors its 88-point sweep',()=>{
 const s=finishedRound({mode:'tito',projects:[0,60]});
 s.variant='tito';
 s.raw=[248,0]; // 258 Tito abnat including last-trick bonus
 Baloot.end(s);
 assert.deepEqual(s.history[0].delta,[88,0]);
 assert.deepEqual(s.scores,[88,0]);
 assert.equal(s.phase,'over');
 assert.deepEqual(s.winners,[0,2]);
});
