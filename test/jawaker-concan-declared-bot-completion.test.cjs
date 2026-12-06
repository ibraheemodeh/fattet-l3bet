'use strict';
/*
 * Official Concan (Jawaker): a player committed to Concan in round five
 * may not lay down partial 51/71-point melds. A 10-card run + 4-card group,
 * or 11-card run + 3-card group, may be laid down together to win.
 * https://blog.jawaker.com/concan-rules/
 * https://blog.jawaker.com/en/how-to-make-a-concan-en/
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../src/engines/rummy.js');
const C=require('../src/engines/cards.js');
const physical=id=>C.deck().find(c=>c.id===id);
const makeHand=ids=>ids.map(id=>id.startsWith('RJ')?
 {id,s:id==='RJ0'?'R':'B',r:id==='RJ0'?16:15,joker:true}:physical(id));
function declared(hand){
 const s=R.create({variant:'concan',players:2,openingThreshold:51});
 Object.assign(s,{phase:'meld',round:5,turn:0,turnNumber:7,discard:[],pending:[],melds:[],
  opened:[false,false],openedTurn:[null,null],added:[false,false],concanDeclared:[true,false],
  mustMeld:false,fireCardId:null,hands:[makeHand(hand),s.hands[1]]});
 assert.equal(new Set(s.hands[0].map(c=>c.id)).size,hand.length);
 return s;
}

test('declared Concan bot does not auto-open ordinary melds before 14-card pattern',()=>{
 const hand=['S2','S3','S4','H10','D10','C10','S6','H6','D6',
  'H2','H3','H4','C5','C7','D8'];
 const s=declared(hand);
 assert.ok(R.opening(s,0),'ordinary 51-point opening is available and must be ignored');
 R.bot(s);
 assert.deepEqual(s.pending,[]);
 assert.deepEqual(s.melds,[]);
 assert.equal(s.opened[0],false);
 assert.equal(s.concanDeclared[0],true);
 assert.equal(s.phase,'draw');
 assert.equal(s.turn,1);
 assert.equal(s.hands[0].length,14);
 assert.equal(s.history.length,0);
});

for(const [name,hand] of [
 ['10-card natural run + four aces',[
  'S2','S3','S4','S5','S6','S7','S8','S9','S10','S11',
  'H14','D14','C14','S14','H2'
 ]],
 ['11-card run with two jokers + three aces',[
  'S2','S3','S4','S5','S6','S7','S8','S9','S10','RJ0','RJ1',
  'H14','D14','C14','H2'
 ]]
]){
 test('declared Concan bot completes legal final round: '+name,()=>{
  const s=declared(hand);
  R.bot(s);
  assert.equal(s.phase,'over');
  assert.equal(s.hands[0].length,0);
  assert.equal(s.opened[0],true);
  assert.equal(s.melds.filter(g=>g.owner===0).length,2);
  assert.equal(s.history.at(-1).concan,true);
  assert.equal(s.history.at(-1).winner,0);
  assert.deepEqual(s.winners,[0]);
  assert.equal(s.draw,false);
  assert.deepEqual(s.pending,[]);
 });
}


test('Concan final-round declaration announces exact 14-card commitment in the local GUI',()=>{
 const {harness}=require('./harness.cjs');
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="concan"]');
 h.eval(`{
  const s=active.state;
  s.round=5;
  s.phase='draw';
  s.turn=0;
  s.opened[0]=false;
  s.concanDeclared[0]=false;
  save();render();
 }`);
 assert.equal(h.document.querySelector('.rummy-concan-commitment'),null);
 h.click('[data-game-choice="declare-concan"]');
 const note=h.document.querySelector('.rummy-concan-commitment');
 assert.ok(note,'declaration must be visible after selecting Concan');
 assert.equal(note.getAttribute('role'),'status');
 assert.match(note.textContent,/١٠.*٤/);
 assert.match(note.textContent,/١١.*٣/);
 assert.equal(h.state().concanDeclared[0],true);
 h.eval(`{active.state.opened[0]=true;save();render();}`);
 assert.equal(h.document.querySelector('.rummy-concan-commitment'),null,'notice must clear after opening');
 assert.deepEqual(h.errors,[]);
});
