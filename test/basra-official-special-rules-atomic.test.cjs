'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Basra=require('../src/engines/basra');
const C=require('../src/engines/cards');
const card=id=>C.deck().find(c=>c.id===id);
const snapshot=s=>JSON.stringify(s);
const clone=s=>JSON.parse(JSON.stringify(s));

test('Basra official card-taking: same value and additional combinations all taken together',()=>{
 const table=['H2','D3','C5','H9'].map(card);
 assert.deepEqual(Basra.capture(table,card('S5')).sort(),['H2','D3','C5'].sort());
 assert.deepEqual(Basra.capture(table,card('S11')).sort(),table.map(c=>c.id).sort());
 assert.deepEqual(Basra.capture(table,card('S12')),[]);
 const queens=[card('H12'),card('C12'),card('H3')];
 assert.deepEqual(Basra.capture(queens,card('D12')).sort(),['H12','C12'].sort());
});

test('Basra 7 diamonds sweeps but only grants basra if no picture cards and ground sum is <= 10',()=>{
 for(const [cards,expectedBasra] of [
  [['S2','H3','C4'],true],
  [['S4','H6'],true],
  [['S5','H6'],false],
  [['S12'],false],
  [['S13','H2'],false]
 ]){
  const s=Basra.create();
  s.turn=0;
  s.hands[0]=[card('D7')];s.table=cards.map(card);
  s.phase='play';s.basras=[0,0];
  const before=s.table.length;
  Basra.play(s,0,'D7');
  assert.equal(s.table.length,0,'7 of diamonds did not sweep '+cards);
  assert.equal(s.lastMove.picked.length,before);
  assert.equal(s.lastMove.basra,expectedBasra,cards.join(','));
  assert.equal(s.basras[0],Number(expectedBasra),cards.join(','));
 }
});

test('Basra rejects out-of-turn or non-owned plays without mutating cards or score',()=>{
 const s=Basra.create();
 const previous=snapshot(s);
 assert.throws(()=>Basra.play(s,1,s.hands[1][0].id),/ليست ورقتك أو ليس دورك/);
 assert.equal(snapshot(s),previous);
 assert.throws(()=>Basra.play(s,0,'nonexistent-card'),/ليست ورقتك أو ليس دورك/);
 assert.equal(snapshot(s),previous);
 assert.throws(()=>Basra.next(s),/الجولة لم تنته/);
 assert.equal(snapshot(s),previous);
});

test('Basra 26:26 ties defer all scoring, carry 30 and 60, then majority claims all carry',()=>{
 const deck=C.deck(),s=Basra.create({target:500});
 s.table=[];s.captured=[deck.slice(0,26),deck.slice(26,52)];
 s.basras=[2,1];s.scores=[10,12];s.history=[];s.carry=0;
 Basra.scoreRound(s);
 assert.deepEqual(s.scores,[10,12]);
 assert.deepEqual(s.history.at(-1).delta,[0,0]);
 assert.equal(s.carry,30);
 s.phase='play';
 s.basras=[4,3];
 Basra.scoreRound(s);
 assert.deepEqual(s.scores,[10,12]);
 assert.equal(s.carry,60);
 s.phase='play';s.basras=[0,0];
 s.captured=[deck.slice(0,27),deck.slice(27,52)];
 const before=clone(s);
 const expected0=before.captured[0].reduce((v,c)=>v+(c.r===14||c.r===11?1:c.r===2&&c.s==='C'?2:c.r===10&&c.s==='D'?3:0),0)+30+60;
 const expected1=before.captured[1].reduce((v,c)=>v+(c.r===14||c.r===11?1:c.r===2&&c.s==='C'?2:c.r===10&&c.s==='D'?3:0),0);
 Basra.scoreRound(s);
 assert.deepEqual(s.scores,[10+expected0,12+expected1]);
 assert.equal(s.carry,0);
 assert.deepEqual(s.history.at(-1).delta,[expected0,expected1]);
});
