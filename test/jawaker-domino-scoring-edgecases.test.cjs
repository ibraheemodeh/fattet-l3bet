const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Domino}=require('../src/engines/table');
const C=require('../src/engines/cards');
const tile=(a,b)=>({id:a+'-'+b,a,b});
const seeded=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};

test('Jawaker Domino two players: blocked round awards opposite tiles to lower-pip hand',()=>{
 const s=Domino.create();
 s.phase='play';s.turn=0;s.stock=[];s.chain=[tile(4,4)];s.passes=0;
 s.hands=[[tile(0,1)],[tile(2,3)]];
 Domino.draw(s,0);assert.equal(s.turn,1);
 Domino.draw(s,1);assert.equal(s.phase,'roundEnd');
 assert.deepEqual(s.scores,[5,0]);assert.deepEqual(s.history.at(-1).delta,[5,0]);
 assert.equal(s.roundWinner,0);
});

test('Jawaker partnered Domino: blocked round compares team pips and awards opponent pips',()=>{
 const s=Domino.create({partner:true});
 s.phase='play';s.turn=0;s.stock=[];s.chain=[tile(6,6)];s.passes=0;
 s.hands=[[tile(0,2)],[tile(2,3)],[tile(0,3)],[tile(1,5)]];
 for(let i=0;i<4;i++)Domino.draw(s,s.turn);
 assert.equal(s.phase,'roundEnd');
 assert.deepEqual(s.scores,[11,0]);assert.deepEqual(s.history.at(-1).delta,[11,0]);
 assert.equal(s.roundWinner%2,0);
});

test('Jawaker Domino: finishing first awards all remaining opponent pips; illegal placements preserve state',()=>{
 const s=Domino.create({partner:true});s.phase='play';s.turn=0;s.firstTile=null;s.chain=[tile(2,2)];
 s.hands=[[tile(2,3)],[tile(0,1)],[tile(4,5)],[tile(5,6)]];
 const illegal=JSON.stringify(s);assert.throws(()=>Domino.play(s,0,'2-3','up'));assert.equal(JSON.stringify(s),illegal);
 Domino.play(s,0,'2-3','right');
 assert.equal(s.phase,'roundEnd');assert.deepEqual(s.scores,[12,0]); // only opponents' 1 + 11 pips; teammate's 9 are excluded
});

test('Jawaker Domino: 20 seeded full partner rounds preserve all 28 distinct tiles and board edge continuity',()=>{
 const initial=C.shuffle;
 try{
  for(let seed=1;seed<=20;seed++){
   C.shuffle=a=>initial(a,seeded(seed));
   const s=Domino.create({partner:true});
   let moves=0;
   while(s.phase==='play'&&moves++<100){
    const legal=Domino.legal(s);
    if(legal.length)Domino.play(s,s.turn,legal[0].id,legal[0].side);
    else Domino.draw(s,s.turn);
    for(let i=0;i<s.chain.length-1;i++)assert.equal(s.chain[i].b,s.chain[i+1].a);
    const all=[...s.hands.flat(),...s.stock,...s.chain];
    assert.equal(all.length,28);
    assert.equal(new Set(all.map(t=>t.id)).size,28);
   }
   assert.equal(s.phase,'roundEnd', 'seed='+seed);
   assert.equal(s.history.length,1);
  }
 }finally{C.shuffle=initial;}
});
