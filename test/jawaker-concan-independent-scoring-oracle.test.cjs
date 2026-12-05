const {test}=require('node:test');
const assert=require('node:assert/strict');
const Cards=require('../src/engines/cards');
const Rummy=require('../src/engines/rummy');

const sample=id=>Cards.deck().find(card=>card.id===id);

function scoringFixture({hand=false,openingThreshold=51}={}){
 const s=Rummy.create({variant:'concan',openingThreshold});
 s.round=5;
 s.turn=0;
 s.turnNumber=21;
 s.phase='meld';
 s.opened=[true,false,true,true];
 s.openedTurn=[hand?21:20,null,19,18];
 s.added=[false,false,false,false];
 s.hands=[
  [],
  [sample('H2'),sample('D14')],
  [sample('S2'),sample('S10'),sample('H14'),{id:'RJ0',s:'R',r:16,joker:true}],
  [sample('H11'),sample('D12'),sample('C13')]
 ];
 return s;
}

test('Jawaker Concan independent oracle: remaining 2, 10, ace, joker and face card values',()=>{
 const s=scoringFixture();
 const pointValues=[
  [sample('S2'),2],
  [sample('S10'),10],
  [sample('H14'),11],
  [{id:'RJ0',s:'R',r:16,joker:true},15],
  [sample('H11'),10],
  [sample('D12'),10],
  [sample('C13'),10]
 ];
 for(const [card,expected] of pointValues)assert.equal(Rummy.points(s,card),expected,card.id);
 Rummy.finish(s,0);
 // Winner -30; player 1 unopened +100, player 2 opened 2+10+11+15=38, player 3 opened 10+10+10=30.
 assert.deepEqual(s.history.at(-1).delta,[-30,100,38,30]);
 assert.equal(s.phase,'over');
 assert.deepEqual(s.scores,[-30,100,38,30]);
});

test('Jawaker Concan independent hand oracle doubles all scoring penalties in both 51 and 71',()=>{
 for(const threshold of [51,71]){
  const s=scoringFixture({hand:true,openingThreshold:threshold});
  Rummy.finish(s,0);
  assert.deepEqual(s.history.at(-1).delta,[-60,200,76,60]);
  assert.deepEqual(s.scores,[-60,200,76,60]);
  assert.equal(s.threshold,threshold);
  assert.equal(s.phase,'over');
 }
});
