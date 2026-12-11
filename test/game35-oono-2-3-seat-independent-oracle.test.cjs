'use strict';
/* Game35 OONO 2/3-seat rules additionally verified against Jawaker:
 * https://blog.jawaker.com/joono-rules/
 * https://blog.jawaker.com/en/oono-rules-en/
 * 108 cards and seven initial cards/player, two-player Reverse/Skip
 * plays twice in succession; 3-player Reverse changes orientation.
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const O=require('../src/engines/oono.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const worth=c=>/^\d$/.test(c.value)?Number(c.value):c.value==='wild'||c.value==='draw4'?50:20;
function physical(s,players){
 assert.equal(s.variant,'oono');assert.equal(s.hands.length,players);
 assert.ok(s.turn>=0&&s.turn<players);
 const all=[...s.hands.flat(),...s.stock,...s.discard];
 assert.equal(all.length,108,'108 physical OONO cards conserved throughout match');
 assert.equal(new Set(all.map(c=>c.id)).size,108);
 assert.ok(['red','blue','green','yellow'].includes(s.color));
 if(s.phase==='over'){
  assert.deepEqual(s.scores,s.hands.map(h=>h.reduce((sum,c)=>sum+worth(c),0)));
  if(!s.draw){
   assert.deepEqual(s.winners,[s.winners[0]]);
   assert.equal(s.hands[s.winners[0]].length,0);
   assert.equal(s.scores[s.winners[0]],0);
  }
 }
}
test('Game35 official two-player Reverse and Skip both return turn to same player',()=>{
 const s=O.create({players:2,rand:seeded(35)});physical(s,2);
 s.turn=0;s.color='red';s.direction=1;
 s.discard=[{id:'test-red-nine',value:'9',color:'red'}];
 s.hands[0]=[{id:'test-reverse',value:'reverse',color:'red'},{id:'test-skip',value:'skip',color:'red'},{id:'test-two',value:'2',color:'red'}];
 O.play(s,0,'test-reverse');
 assert.equal(s.direction,-1);assert.equal(s.turn,0,'reverse must skip opposing two-player seat');
 O.play(s,0,'test-skip');
 assert.equal(s.turn,0,'skip must skip opposing two-player seat');
});
test('Game35 official three-player Reverse changes direction, +2 skips and costs exactly two cards',()=>{
 const s=O.create({players:3,rand:seeded(36)});
 physical(s,3);
 s.turn=0;s.color='green';s.direction=1;
 s.discard=[{id:'test-green-nine',value:'9',color:'green'}];
 s.hands[0]=[{id:'test-green-reverse',value:'reverse',color:'green'},
  {id:'test-green-draw2',value:'draw2',color:'green'},
  {id:'test-green-five',value:'5',color:'green'}];
 O.play(s,0,'test-green-reverse');
 assert.equal(s.direction,-1);assert.equal(s.turn,2,'reverse now walks counterclockwise in 3 seats');
 s.turn=0;s.color='green';s.discard=[{id:'test-green-six',value:'6',color:'green'}];
 const nextBefore=s.hands[2].length,otherBefore=s.hands[1].length;
 O.play(s,0,'test-green-draw2');
 assert.equal(s.hands[2].length,nextBefore+2,'negative direction next seat draws exactly two');
 assert.equal(s.hands[1].length,otherBefore,'non-target seat never draws');
 assert.equal(s.turn,1,'draw2 skips punished seat according to direction');
 assert.equal(s.debt,0,'ordinary OONO does not permit stacking +2');
});
for(const players of [2,3]){
 test('Game35 '+players+' seats: 250 seeded complete matches with 108-card oracle and final hand scores',{timeout:180000},()=>{
  let games=0,actions=0,draws=0,max=0,reloads=0;
  for(let seed=1;seed<=250;seed++){
   const rand=seeded((seed*1000009+players*35)>>>0);
   let s=O.create({players,variant:'oono',rand});
   physical(s,players);
   assert.equal(s.hands.length,players);
   assert.ok(s.hands.every(h=>h.length===7));
   assert.equal(s.stock.length,108-players*7-1);
   assert.notEqual(s.discard.at(-1).color,'wild','opening card cannot be wild or draw4');
   let steps=0;
   for(;steps<3000&&s.phase!=='over';steps++){
    O.bot(s,rand);physical(s,players);actions++;
    if(steps%61===0){
     const json=JSON.stringify(s);
     s=JSON.parse(json);assert.equal(JSON.stringify(s),json);reloads++;
    }
   }
   assert.equal(s.phase,'over','stuck match seed='+seed+' seats='+players);
   if(s.draw)draws++;
   max=Math.max(max,steps);games++;
  }
  assert.equal(games,250);
  assert.ok(actions>2500&&reloads>=250);
  console.log(JSON.stringify({game:35,players,games,actions,max,draws,reloads}));
 });
}
