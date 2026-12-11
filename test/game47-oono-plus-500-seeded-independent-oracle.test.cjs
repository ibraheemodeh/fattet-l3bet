'use strict';
// Game47 OONO Plus independent 108-card, legal-card, stacked debt and score oracle.
// Sources: https://blog.jawaker.com/oonoplus-rules/
//          https://blog.jawaker.com/en/oonoplus-rules-en/
const {test}=require('node:test'),assert=require('node:assert/strict');
const O=require('../src/engines/oono.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const colors=['red','yellow','green','blue'];
const worth=c=>/^\d$/.test(c.value)?Number(c.value):c.color==='wild'?50:20;
function validate(s,n,seed){
 assert.equal(s.kind,'oono');assert.equal(s.variant,'oono-plus');
 assert.equal(s.hands.length,n);assert.equal(s.scores.length,n);
 assert.ok(s.turn>=0&&s.turn<n&&s.dealer>=0&&s.dealer<n);
 assert.ok([1,-1].includes(s.direction));assert.ok(colors.includes(s.color));
 assert.ok(s.debt>=0&&s.debt%2===0);assert.ok(['play','color','over'].includes(s.phase));
 const cards=[...s.hands.flat(),...s.stock,...s.discard];
 assert.equal(cards.length,108,'108 physical cards seed '+seed);
 assert.equal(new Set(cards.map(c=>c.id)).size,108,'duplicate card seed '+seed);
 assert.ok(cards.every(c=>[...colors,'wild'].includes(c.color)));
 if(s.phase==='over'){
  assert.deepEqual(s.scores,s.hands.map(h=>h.reduce((n,c)=>n+worth(c),0)));
  if(!s.draw){assert.equal(s.winners.length,1);assert.equal(s.scores[s.winners[0]],0);}
 }
}
function independentLegal(s){
 if(s.phase!=='play')return [];
 const top=s.discard.at(-1);
 return s.hands[s.turn].filter(c=>{
  if(s.debt)return c.value==='draw2'&&top.value==='draw2'||c.value==='draw4'&&['draw2','draw4'].includes(top.value);
  if(s.drawn&&s.drawn!==c.id)return false;
  if(c.value==='draw4'&&s.hands[s.turn].some(x=>x.color===s.color))return false;
  return c.color==='wild'||c.color===s.color||c.value===top.value;
 }).map(c=>c.id);
}
test('Game47 500 complete seeded OONO Plus games across two, three and four players, independent move and scoring oracle',{timeout:600000},()=>{
 let games=0,actions=0,stacked=0,reloads=0,draws=0;const byPlayers={2:0,3:0,4:0};
 for(let seed=1;seed<=500;seed++){
  const n=2+seed%3,rng=seeded((Math.imul(seed,1000009)+47)>>>0);
  let s=O.create({variant:'oono-plus',players:n,rand:rng}),steps=0;
  validate(s,n,seed);byPlayers[n]++;
  assert.equal(s.turn,(s.dealer+1)%n);
  assert.deepEqual(s.hands.map(h=>h.length),Array(n).fill(7));
  assert.equal(s.stock.length,108-7*n-1);assert.notEqual(s.discard[0].color,'wild');
  for(;steps<8000&&s.phase!=='over';steps++){
   if(s.phase==='play')assert.deepEqual(O.legal(s),independentLegal(s),'published legal actions seed '+seed);
   const debt=s.debt,before=s.hands.map(h=>h.length);
   O.bot(s,rng);actions++;
   if(debt>0&&s.debt>debt)stacked++;
   if(s.hands.some((h,p)=>h.length>before[p]))draws++;
   validate(s,n,seed);
   if(steps%49===0){const json=JSON.stringify(s);s=JSON.parse(json);assert.equal(JSON.stringify(s),json);reloads++;}
  }
  assert.equal(s.phase,'over','complete match stalled seed '+seed);
  games++;
 }
 assert.equal(games,500);assert.ok(actions>10000&&reloads>=500);
 assert.ok([2,3,4].every(n=>byPlayers[n]>160));
 console.log(JSON.stringify({game:47,games,actions,stacked,draws,reloads,byPlayers}));
});
test('Game47 asymmetric +2/+4 stacking and atomic debt payment with four players',()=>{
 const card=(id,color,value)=>({id,color,value}),s=O.create({variant:'oono-plus',rand:seeded(4701)});
 Object.assign(s,{phase:'play',turn:0,color:'red',debt:0,direction:1,discard:[card('top','red','5')]});
 s.hands[0]=[card('two0','red','draw2'),card('keep0','blue','3')];
 s.hands[1]=[card('two1','blue','draw2'),card('keep1','green','3')];
 s.hands[2]=[card('four2','wild','draw4'),card('keep2','green','5')];
 s.hands[3]=[card('two3','yellow','draw2'),card('keep3','green','7')];
 O.play(s,0,'two0');assert.equal(s.debt,2);assert.equal(s.turn,1);
 assert.deepEqual(O.legal(s),['two1']);
 O.play(s,1,'two1');assert.equal(s.debt,4);assert.equal(s.turn,2);
 assert.deepEqual(O.legal(s),['four2']);
 O.play(s,2,'four2','yellow');assert.equal(s.debt,8);assert.equal(s.turn,3);
 assert.deepEqual(O.legal(s),[],'+2 cannot respond to +4');
 const before=s.hands[3].length;
 O.draw(s,3);assert.equal(s.hands[3].length,before+8);
 assert.equal(s.turn,0);assert.equal(s.debt,0);
});
test('Game47 official special two-seat +2 answered with +4 imposes eight cards',()=>{
 const card=(id,color,value)=>({id,color,value});
 const s=O.create({variant:'oono-plus',players:2,rand:seeded(4702)});
 Object.assign(s,{phase:'play',turn:0,color:'red',debt:0,discard:[card('top','red','5')]});
 s.hands[0]=[card('two','red','draw2'),card('keep0','green','7')];
 s.hands[1]=[card('four','wild','draw4'),card('keep1','blue','8')];
 O.play(s,0,'two');assert.equal(s.debt,2);assert.equal(s.turn,1);
 assert.deepEqual(O.legal(s),['four']);
 O.play(s,1,'four','blue');assert.equal(s.debt,8,'Jawaker two-player draw2/draw4 special');
 assert.equal(s.turn,0);
 const before=s.hands[0].length;O.draw(s,0);
 assert.equal(s.hands[0].length,before+8);assert.equal(s.debt,0);
});
test('Game47 two-player reverse/skip and undeclared OONO challenge',()=>{
 const card=(id,color,value)=>({id,color,value});
 const s=O.create({players:2,variant:'oono-plus',rand:seeded(4703)});
 Object.assign(s,{phase:'play',turn:0,color:'red',direction:1,discard:[card('top','red','1')]});
 s.hands[0]=[card('reverse','red','reverse'),card('skip','red','skip'),card('other','red','2')];
 O.play(s,0,'reverse');assert.equal(s.turn,0);
 O.play(s,0,'skip');assert.equal(s.turn,0);
 s.hands[0]=[card('beforeLast','red','3'),card('last','blue','4')];
 O.play(s,0,'beforeLast');assert.equal(s.turn,1);assert.equal(s.vulnerable,0);
 assert.ok(O.choices(s,1).some(x=>x.id==='challenge'));
 const before=s.hands[0].length;O.act(s,1,'challenge');
 assert.equal(s.hands[0].length,before+2);assert.equal(s.turn,1);
});
