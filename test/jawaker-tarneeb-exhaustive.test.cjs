const {test}=require('node:test'),assert=require('node:assert/strict');
const Tarneeb=require('../src/engines/tarneeb');
const Cards=require('../src/engines/cards');

const seeded=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function independentScore(bid,tricks,solo){const opposite=13-tricks;if(tricks>=bid)return [tricks===13?(solo?26:16):tricks,0];return [bid===13?-16:-bid,opposite===13?(solo?26:16):opposite];}

test('Tarneeb: exhaustive bid / trick / solo versus shared 13 scoring combinations',()=>{
 for(let bid=7;bid<=13;bid++)for(let got=0;got<=13;got++)
  for(const bidder of [0,1])for(const solo of [true,false]){
   const s=Tarneeb.create();s.target=999;s.bid=bid;s.bidder=bidder;s.phase='collect';
   s.tricks=bidder===0?[got,13-got]:[13-got,got];s.scores=[0,0];
   const seats=bidder===0?[0,2]:[1,3],opponents=bidder===0?[1,3]:[0,2];
   const distribute=(pair,n)=>{s.personalTricks[pair[0]]=n===13&&!solo?7:n;s.personalTricks[pair[1]]=n===13&&!solo?6:0;};
   distribute(seats,got);distribute(opponents,13-got);
   const expected=independentScore(bid,got,solo);
   Tarneeb.scoreRound(s);
   assert.deepEqual(s.scores,bidder===0?expected:expected.slice().reverse(),
    `bid=${bid} got=${got} bidder=${bidder} solo=${solo}`);
   assert.equal(s.history.at(-1).delta.reduce((a,b)=>a+b,0),expected[0]+expected[1]);
   assert.equal(s.phase,'roundEnd');
 }
});
test('Tarneeb: 80 deterministic full deals preserve all cards and exactly 13 tricks',()=>{
 for(let seed=1;seed<=80;seed++){
   const s=Tarneeb.create({target:999,rand:seeded(seed)});
   // First bidder takes seven; remaining bidders pass, guaranteeing a play phase.
   Tarneeb.bid(s,0,7);
   for(let p=0;p<3;p++)Tarneeb.bid(s,s.turn,null);
   assert.equal(s.phase,'trump');
   Tarneeb.trump(s,s.turn,Cards.suits[seed%Cards.suits.length]);
   let completed=0;
   while(s.phase==='play'||s.phase==='collect'){
     if(s.phase==='collect'){
       assert.equal(s.trick.length,4);
       assert.equal(new Set(s.trick.map(x=>x.p)).size,4);
       assert.equal(s.tricks.reduce((a,b)=>a+b,0),++completed);
       Tarneeb.collect(s);continue;
     }
     const p=s.turn,options=Tarneeb.legal(s,p);
     assert.ok(options.length>=1);
     assert.ok(options.every(id=>s.hands[p].some(c=>c.id===id)));
     const forbidden=s.hands[p].find(c=>!options.includes(c.id));
     if(forbidden){const old=JSON.stringify(s);assert.throws(()=>Tarneeb.play(s,p,forbidden.id));assert.equal(JSON.stringify(s),old);}
     const card=options[(seed+completed+p)%options.length];
     Tarneeb.play(s,p,card);
   }
   assert.equal(completed,13,`seed=${seed}`);
   assert.equal(s.phase,'roundEnd');
   assert.ok(s.hands.every(h=>h.length===0));
   assert.equal(s.lastTrick.length,4);
   assert.equal(s.history.length,1);
   assert.equal(s.history[0].tricks.reduce((a,b)=>a+b,0),13);
   assert.equal(s.history[0].personalTricks.reduce((a,b)=>a+b,0),13);
   assert.equal(s.history[0].personalTricks[0]+s.history[0].personalTricks[2],
    s.history[0].tricks[0]);
   assert.equal(s.history[0].personalTricks[1]+s.history[0].personalTricks[3],
    s.history[0].tricks[1]);
 }
});
test('Tarneeb: all-pass redeals and excluded bidder cannot bid again',()=>{
 const s=Tarneeb.create({rand:seeded(5)}),first=s.round;
 Tarneeb.bid(s,s.turn,null);
 assert.throws(()=>Tarneeb.bid(s,(s.turn+3)%4,7));
 for(let i=0;i<3;i++)Tarneeb.bid(s,s.turn,null);
 assert.equal(s.round,first+1);assert.equal(s.phase,'bid');
 assert.equal(s.bid,6);assert.equal(s.passed.length,0);
});
