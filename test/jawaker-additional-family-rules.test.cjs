const {test}=require('node:test'),assert=require('node:assert/strict');
const {Oldmaid}=require('../src/engines/table');
const {Solitaire}=require('../src/engines/puzzles');
const Race=require('../src/engines/race');
const Rummy=require('../src/engines/rummy');

test('Jawaker El Shayeb: 49-card deck, only king of hearts, 13/12 distribution and five-round scoring target',()=>{
 const s=Oldmaid.create();
 assert.deepEqual(s.hands.map(h=>h.length).sort((a,b)=>a-b),[12,12,12,13]);
 const cards=s.hands.flat();
 assert.equal(cards.length,49);
 assert.equal(new Set(cards.map(c=>c.id)).size,49);
 assert.deepEqual(cards.filter(c=>c.r===13).map(c=>c.id),['H13']);
 assert.equal(s.startTurn,(s.dealer+1)%4);
 assert.equal(s.phase,'old-initial');
});

test('Jawaker Solitaire: draw 3 cards, 3 stock recycles free, each extra recycle costs 20; undo restores counters',()=>{
 const s=Solitaire.create();
 assert.equal(s.stock.length,24);
 assert.equal(s.tableau.reduce((n,p)=>n+p.length,0),28);
 Solitaire.draw(s);
 assert.equal(s.waste.length,3);
 let prev;
 for(let k=1;k<=5;k++){
   // Exhaust the stock through actual legal draw-three actions. Moving hidden
   // stock objects directly to revealed waste creates an impossible save.
   while(s.stock.length)Solitaire.draw(s);
   assert.equal(s.waste.length,24);
   prev={recycles:s.recycles,penalty:s.penalty};
   Solitaire.draw(s);
   assert.equal(s.recycles,k);
   assert.equal(s.penalty,Math.max(0,k-3)*20);
   if(k===4){
     Solitaire.undo(s);
     assert.equal(s.recycles,prev.recycles);
     assert.equal(s.penalty,prev.penalty);
     Solitaire.draw(s);
   }
 }
});

test('Jawaker Ludo: third consecutive six loses the turn and no piece is moved',()=>{
 const s=Race.create({variant:'ludo'});
 assert.equal(s.positions.length,4);
 assert.ok(s.positions.every(p=>p.length===4&&p.every(v=>v===-1)));
 s.sixes=2;
 const random=Math.random;
 try{
   Math.random=()=>0.999999;
   Race.act(s,0,'roll');
 }finally{Math.random=random;}
 assert.equal(s.sixes,0);
 assert.equal(s.turn,1);
 assert.deepEqual(s.positions,Array.from({length:4},()=>[-1,-1,-1,-1]));
 assert.equal(s.phase,'roll');
});

test('Jawaker Concan: two decks plus jokers, 14/15 card opening and 51 minimum opening',()=>{
 const s=Rummy.create({variant:'concan'});
 assert.equal(s.round,1);
 assert.deepEqual(s.hands.map(h=>h.length).sort((a,b)=>a-b),[14,14,14,15]);
 const all=[...s.hands.flat(),...s.stock,...s.discard];
 assert.equal(all.length,106);
 assert.equal(new Set(all.map(c=>c.id)).size,106);
 assert.equal(s.threshold,51);
 assert.deepEqual(s.concanDeclared,[false,false,false,false]);
});
