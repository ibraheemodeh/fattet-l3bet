'use strict';
/* Game35 Jawaker OONO ordinary (NOT OONO Plus stacking).
 * Arabic https://blog.jawaker.com/joono-rules/
 * English https://blog.jawaker.com/en/oono-rules-en/
 * 108 cards, 4 colors, 7 cards each, reverse/skip/+2/+4, wild,
 * announce/challenge +2, winner zero, hand-penalty point ranking.
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const O=require('../src/engines/oono.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const palette=['red','yellow','green','blue'];
const physical=s=>{
 assert.equal(s.kind,'oono');assert.equal(s.variant,'oono');
 assert.equal(s.hands.length,4);
 assert.ok(s.turn>=0&&s.turn<4&&[1,-1].includes(s.direction));
 const cards=[...s.stock,...s.discard,...s.hands.flat()];
 assert.equal(cards.length,108,'all 108 unique original OONO cards must be present');
 assert.equal(new Set(cards.map(c=>c.id)).size,108);
 assert.ok(cards.every(c=>palette.includes(c.color)||c.color==='wild'));
 assert.ok(palette.includes(s.color));
 assert.ok(s.hands.every(h=>h.length>=0));
 if(s.phase==='over'){
  const score=s.hands.map(h=>h.reduce((n,c)=>n+(/^\d$/.test(c.value)?+c.value:c.color==='wild'?50:20),0));
  assert.deepEqual(s.scores,score,'independent published OONO point oracle');
  assert.ok(s.draw?s.winners.length===0:s.winners.length===1);
  if(!s.draw){assert.equal(s.scores[s.winners[0]],0);assert.equal(s.hands[s.winners[0]].length,0);}
 }
};
const same=(a,b)=>assert.deepEqual([...a].sort(),[...b].sort());
function legalOracle(s,p){
 if(s.phase!=='play'||p!==s.turn)return [];
 const top=s.discard.at(-1);
 return s.hands[p].filter(c=>{
  if(s.debt)return false;
  if(c.value==='draw4'&&s.hands[p].some(v=>v.color===s.color))return false;
  if(s.drawn&&c.id!==s.drawn)return false;
  return c.color==='wild'||c.color===s.color||c.value===top.value;
 }).map(c=>c.id);
}
test('Game35 OONO: 108 cards, 7 each, valid original non-wild opener, four colors',()=>{
 const d=O.deck();
 assert.equal(d.length,108);assert.equal(new Set(d.map(c=>c.id)).size,108);
 for(const color of palette)assert.equal(d.filter(c=>c.color===color).length,25);
 assert.equal(d.filter(c=>c.value==='wild').length,4);
 assert.equal(d.filter(c=>c.value==='draw4').length,4);
 for(let seed=1;seed<=100;seed++){
  const s=O.create({variant:'oono',rand:seeded(seed)});
  physical(s);
  assert.ok(s.dealer>=0&&s.dealer<4);
  assert.equal(s.turn,(s.dealer+1)%4,'dealer-left official opener');
  assert.deepEqual(s.hands.map(h=>h.length),[7,7,7,7]);
  assert.equal(s.stock.length,79);
  assert.equal(s.discard.length,1);
  assert.notEqual(s.discard[0].color,'wild');
  assert.equal(s.color,s.discard[0].color);
 }
});
test('Game35 OONO: reverse direction, skip next seat, draw-two 2 cards and skip; no stacking',()=>{
 const s=O.create({variant:'oono',rand:seeded(351)});
 const c=(id,value)=>({id,color:'red',value});
 s.phase='play';s.turn=0;s.color='red';s.direction=1;
 s.discard=[c('test-top','4')];
 s.hands[0]=[c('test-skip','skip'),c('test-remain','1')];
 const n1=s.hands[1].length;
 O.play(s,0,'test-skip');
 assert.equal(s.turn,2,'skip must miss seat 1');
 s.turn=0;s.hands[0]=[c('test-draw2','draw2'),c('test-remain2','1')];
 s.discard=[c('test-top2','2')];s.color='red';
 const n2=s.hands[1].length;
 O.play(s,0,'test-draw2');
 assert.equal(s.hands[1].length,n2+2);
 assert.equal(s.turn,2,'regular OONO draw2 skips punished opponent');
 assert.equal(s.debt,0,'regular OONO must not stack draw2');
 s.turn=0;s.discard=[c('test-top3','3')];s.hands[0]=[c('test-rev','reverse'),c('test-remain3','2')];s.color='red';
 O.play(s,0,'test-rev');assert.equal(s.direction,-1);assert.equal(s.turn,3);
 const two=O.create({players:2,variant:'oono',rand:seeded(352)});
 two.turn=0;two.color='red';two.discard=[c('test-top4','2')];two.hands[0]=[c('test-rev2','reverse'),c('test-remain4','1')];
 O.play(two,0,'test-rev2');assert.equal(two.turn,0,'reverse with 2 players skips the other player');
});
test('Game35 OONO: wild draw4 only when no active color card; failed OONO announce challenge costs 2',()=>{
 const s=O.create({variant:'oono',rand:seeded(353)});
 s.turn=0;s.phase='play';s.color='red';s.discard=[{id:'test-top',color:'red',value:'5'}];
 const red={id:'g-red',color:'red',value:'2'},plus4={id:'g-plus4',color:'wild',value:'draw4'},
  wild={id:'g-wild',color:'wild',value:'wild'};
 s.hands[0]=[red,plus4,wild];
 assert.ok(!O.legal(s,0).includes('g-plus4'),'not allowed to +4 while holding current color');
 s.hands[0]=[plus4,wild];
 assert.ok(O.legal(s,0).includes('g-plus4'));
 O.play(s,0,'g-wild','green');
 assert.equal(s.color,'green');assert.equal(s.turn,1);
 assert.equal(s.vulnerable,0);
 assert.ok(O.choices(s,1).some(x=>x.id==='challenge'));
 const len=s.hands[0].length;
 O.act(s,1,'challenge');
 assert.equal(s.hands[0].length,len+2);
 assert.equal(s.vulnerable,null);assert.equal(s.turn,1,'challenge does not spend turn');
});
test('Game35 OONO: a prior OONO announcement protects player from challenge',()=>{
 const s=O.create({variant:'oono',rand:seeded(354)});
 s.phase='play';s.turn=0;s.color='red';s.discard=[{id:'top-test',color:'red',value:'1'}];
 s.hands[0]=[{id:'g-red2',color:'red',value:'2'},{id:'g-blue3',color:'blue',value:'3'}];
 assert.ok(O.choices(s,0).some(x=>x.id==='announce'));
 O.act(s,0,'announce');
 O.play(s,0,'g-red2');
 assert.equal(s.vulnerable,null);
 assert.ok(!O.choices(s,1).some(x=>x.id==='challenge'));
});
test('Game35 OONO: 500 seeded complete four-seat matches, independent legal cards and 108-card physical accounting',{timeout:420000},()=>{
 let games=0,turns=0,draws=0,reverses=0,skips=0,restores=0,maxActions=0;
 for(let seed=1;seed<=500;seed++){
  const rng=seeded((seed*1000009+35)>>>0);
  let s=O.create({variant:'oono',rand:rng}),steps=0;
  for(;steps<6000&&s.phase!=='over';steps++){
   physical(s);turns++;
   if(s.phase==='play'){
    same(O.legal(s,s.turn),legalOracle(s,s.turn));
    if(s.vulnerable!==null&&s.vulnerable!==s.turn){
     assert.ok(O.choices(s).some(x=>x.id==='challenge'));
    }
   }
   const before=s.hands.map(h=>h.length),oldMoves=s.moves,phase=s.phase;
   O.bot(s,rng);
   physical(s);
   assert.ok(s.moves===oldMoves||s.moves===oldMoves+1);
   if(s.hands.some((h,p)=>h.length>before[p]))draws++;
   if(s.direction===-1)reverses++;
   if(s.moves>oldMoves&&s.turn!==((oldMoves+1)%4))skips++;
   if(steps%117===0){
    const json=JSON.stringify(s);s=JSON.parse(json);
    assert.equal(JSON.stringify(s),json);restores++;
   }
  }
  assert.equal(s.phase,'over','OONO seeded full match stalled '+seed);
  if(!s.draw)assert.equal(s.hands[s.winners[0]].length,0);
  assert.deepEqual(s.scores,s.hands.map(h=>h.reduce((n,c)=>n+(/^\d$/.test(c.value)?+c.value:c.color==='wild'?50:20),0)));
  games++;maxActions=Math.max(maxActions,steps);
 }
 assert.equal(games,500);assert.ok(turns>20000&&restores>=500,'all 500 matches must be fully played and independently reloaded');
 console.log(JSON.stringify({game:35,games,turns,draws,reverses,skips,restores,maxActions}));
});
