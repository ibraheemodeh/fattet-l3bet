'use strict';
/* Game28 Tonj independent 104-card and complete 500-match gate.
 * Jawaker: https://blog.jawaker.com/tonj-rules/
 * https://blog.jawaker.com/en/tonj-rules-en/
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const T=require('../src/engines/tonj.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const rank=c=>c.r===14?1:c.r,red=c=>c.s==='H'||c.s==='D';
const cards=s=>[...s.reserves.flat(),...s.stocks.flat(),...s.wastes.flat(),...s.houses.flat(),...s.foundations.flat(),...s.exposed.filter(Boolean)];
function oracle(s){
 assert.equal(s.kind,'tonj');assert.equal(s.houses.length,8);assert.equal(s.foundations.length,8);
 assert.equal(s.reserves.length,2);assert.equal(s.stocks.length,2);
 const pile=cards(s);
 assert.equal(pile.length,104,'must preserve 104 cards');
 assert.equal(new Set(pile.map(c=>c.id)).size,104,'must not duplicate two decks');
 assert.ok(pile.every(c=>!c.joker&&/^[01]-[SHDC]/.test(c.id)));
 assert.ok(s.foundations.every(f=>f.every((c,i)=>i?c.s===f[i-1].s&&rank(c)===rank(f[i-1])+1:rank(c)===1)),'foundations must build A to K by suit');
 assert.ok(s.houses.every(h=>h.every((c,i)=>!i||red(c)!==red(h[i-1])&&rank(c)===rank(h[i-1])-1)),'houses must alternate red/black and descend');
 if(s.phase==='over')assert.ok(s.draw?s.winners.length===0:s.winners.length===1);
}
test('Game28 Tonj: two players each own 52 physical cards and 13-card reserve',()=>{
 const s=T.create({variant:'tonj',rand:seeded(280)});oracle(s);
 assert.deepEqual(s.reserves.map(x=>x.length),[13,13]);
 assert.deepEqual(s.stocks.map(x=>x.length),[35,35]);
 assert.deepEqual(s.houses.map(x=>x.length),Array(8).fill(1));
 assert.deepEqual(s.foundations.map(x=>x.length),Array(8).fill(0));
});
test('Game28 Tonj: independent legal build directions, invalid action is atomic',()=>{
 const s=T.create({variant:'tonj',rand:seeded(281)});
 for(const m of T.raw(s,s.turn)){
  const c=m.src.c,target=m.to.type==='house'?s.houses[m.to.index]:m.to.type==='foundation'?s.foundations[m.to.index]:null;
  if(!target)continue;
  if(m.to.type==='house'&&target.length)assert.ok(red(c)!==red(target.at(-1))&&rank(c)===rank(target.at(-1))-1);
  if(m.to.type==='foundation')assert.ok(target.length?c.s===target.at(-1).s&&rank(c)===rank(target.at(-1))+1:rank(c)===1);
 }
 const before=JSON.stringify(s);
 assert.throws(()=>T.act(s,1,'draw'));
 assert.equal(JSON.stringify(s),before);
});
test('Game28 Tonj: automatic Tonj umpire forbids skipping compulsory foundation, no missed foundation challenge possible',()=>{
 let foundReserve=false,foundHouse=false;
 for(let seed=1;seed<=2000&&(!foundReserve||!foundHouse);seed++){
  const s=T.create({variant:'tonj',rand:seeded(seed)});s.turn=0;
  const raw=T.raw(s,0),reserve=raw.filter(m=>m.src.type==='reserve'&&m.to.type==='foundation');
  const otherFoundation=raw.filter(m=>m.src.type!=='reserve'&&m.to.type==='foundation');
  const other=raw.filter(m=>m.to.type!=='foundation');
  if(!foundReserve&&reserve.length&&other.length){
   const available=T.choices(s,0);
   assert.ok(available.length>0&&available.every(x=>x.src.type==='reserve'&&x.to.type==='foundation'));
   const wrong=other[0],id='move:'+wrong.src.type+':'+wrong.src.index+':'+wrong.to.type+':'+wrong.to.index;
   const before=JSON.stringify(s);
   assert.throws(()=>T.act(s,0,id),/إلزامي|تركيب/);
   assert.equal(JSON.stringify(s),before);
   foundReserve=true;
  }
  if(!foundHouse&&!reserve.length&&otherFoundation.length&&other.length){
   const available=T.choices(s,0);
   assert.ok(available.length>0&&available.every(x=>x.to.type==='foundation'));
   const wrong=other[0],id='move:'+wrong.src.type+':'+wrong.src.index+':'+wrong.to.type+':'+wrong.to.index;
   const before=JSON.stringify(s);
   assert.throws(()=>T.act(s,0,id),/إلزامي|تركيب/);
   assert.equal(JSON.stringify(s),before);
   foundHouse=true;
  }
 }
 assert.ok(foundReserve,'Fixture must cover compulsory reserve->foundation');
 assert.ok(foundHouse,'Fixture must cover other compulsory foundation');
});
test('Game28 Tonj: 500 seeded full games must finish without infinite cycles',{timeout:450000},()=>{
 let matches=0,moves=0,draws=0,restores=0,maxSteps=0;const blocked=[];
 for(let seed=1;seed<=500;seed++){
  const rand=seeded((seed*1000009+28)>>>0);let s=T.create({variant:'tonj',rand}),n=0;oracle(s);
  for(;n<6500&&s.phase!=='over';n++){
   const prev=s.moves,p=s.turn;
   assert.ok(T.choices(s,p).length,'turn must offer a move, draw or end');
   T.bot(s,rand);oracle(s);
   assert.ok(s.moves===prev||s.moves===prev+1);
   moves++;
   if(n%401===0){const json=JSON.stringify(s);s=JSON.parse(json);assert.equal(JSON.stringify(s),json);restores++;}
  }
  if(s.phase!=='over')blocked.push({seed,steps:n,reserves:s.reserves.map(h=>h.length),foundations:s.foundations.map(h=>h.length)});
  if(s.draw)draws++;
  maxSteps=Math.max(maxSteps,n);matches++;
 }
 assert.equal(matches,500);
 assert.deepEqual(blocked,[],'Stalled Tonj bot matches: '+JSON.stringify(blocked.slice(0,20)));
 console.log(JSON.stringify({game:28,matches,moves,draws,restores,maxSteps}));
});
