'use strict';
/* Game32 Ronda independent Jawaker Moroccan 40-card match oracle.
 * Official https://blog.jawaker.com/ronda-rules/
 * https://blog.jawaker.com/en/ronda-rules-en/
 * 40 physical cards, two seats, 3 cards each and four table, 36 plays,
 * 7->10 rank connection, capture sweep, Bwahad/Bkhamsa/Beshara & Maysa.
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const R=require('../src/engines/ronda.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const ranks=[1,2,3,4,5,6,7,10,11,12];
const locations=s=>[...s.stock,...s.table,...s.hands.flat(),...s.captured.flat()];
function physical(s){
 assert.equal(s.kind,'ronda');
 assert.deepEqual(s.hands.length,2);
 assert.equal(s.dealer,1);
 assert.ok([0,1].includes(s.turn));
 assert.equal(s.phase==='over'||s.phase==='play',true);
 const cards=locations(s),unique=new Set(cards.map(c=>c.id));
 assert.equal(cards.length,40,'40 physical cards at all times');
 assert.equal(unique.size,40,'Ronda card duplication or loss');
 assert.ok(cards.every(c=>ranks.includes(c.r)&&['S','H','D','C'].includes(c.s)));
 if(s.phase==='over'){
  assert.equal(s.stock.length,0);assert.equal(s.table.length,0);
  assert.ok(s.hands.every(h=>h.length===0));
  assert.deepEqual(s.scores,s.captured.map((h,p)=>h.length+s.bonus[p]));
  const top=Math.max(...s.scores);
  assert.deepEqual(s.winners,s.scores.map((v,p)=>v===top?p:-1).filter(p=>p>=0));
  assert.equal(s.draw,s.scores[0]===s.scores[1]);
 }
}
function independentCapture(table,card){
 let r=ranks.indexOf(card.r);
 if(!table.some(t=>t.r===card.r))return [];
 const ids=[];
 while(r<ranks.length){
  const group=table.filter(t=>t.r===ranks[r]);
  if(!group.length)break;
  ids.push(...group.map(t=>t.id));r++;
 }
 return ids.sort();
}
test('Game32: official 40 cards, 3 in each hand, 4 unique table ranks and stock 30',()=>{
 for(let seed=1;seed<=100;seed++){
  const s=R.create({rand:seeded(seed)});
  physical(s);
  assert.deepEqual(s.hands.map(h=>h.length),[3,3]);
  assert.equal(s.table.length,4);
  assert.equal(new Set(s.table.map(c=>c.r)).size,4);
  assert.equal(s.stock.length,30);
  assert.equal(s.turn,0,'dealer is seat 1, non-dealer starts');
 }
});
test('Game32: rank 7 connects to 10, 11, 12; independent ordered capture',()=>{
 const s=R.create({rand:seeded(321)});
 s.table=[{id:'H6',s:'H',r:6},{id:'C7',s:'C',r:7},
          {id:'D10',s:'D',r:10},{id:'C11',s:'C',r:11},
          {id:'D12',s:'D',r:12},{id:'S2',s:'S',r:2}];
 assert.deepEqual(independentCapture(s.table,{id:'S6',s:'S',r:6}),['C11','C7','D10','D12','H6'].sort());
 assert.deepEqual(R.capture(s,{id:'S6',s:'S',r:6}).sort(),independentCapture(s.table,{id:'S6',s:'S',r:6}));
 s.table=s.table.filter(x=>x.r!==10);
 assert.deepEqual(independentCapture(s.table,{id:'S6',s:'S',r:6}),['H6','C7'].sort());
 assert.deepEqual(R.capture(s,{id:'S6',s:'S',r:6}).sort(),['H6','C7'].sort());
});
test('Game32: Bwahad then Bkhamsa then Beshara recaptures cards; Maysa bonus',()=>{
 const s=R.create({rand:seeded(322)});
 const make=(suit)=>({id:suit+'6',s:suit,r:6,ronda:true});
 s.table=[];s.stock=[];
 s.hands=[[make('H'),make('S')],[make('C'),make('D')]];
 s.captured=[[],[]];s.bonus=[0,0];s.turn=0;s.last=null;s.lastCapture=null;s.chain=null;
 R.play(s,0,'H6');
 assert.deepEqual(s.table.map(x=>x.id),['H6']);
 R.play(s,1,'C6');
 assert.deepEqual(s.captured.map(x=>x.length),[0,2]);
 assert.equal(s.bonus[1],2,'Bwahad +1 and clearing table Maysa +1');
 R.play(s,0,'S6');
 assert.deepEqual(s.captured.map(x=>x.length),[3,0]);
 assert.deepEqual(s.bonus,[5,0],'Bkhamsa +5, old Bwahad+Maysa rescinded after reversal');
 R.play(s,1,'D6');
 assert.equal(s.phase,'over');
 assert.deepEqual(s.captured.map(x=>x.length),[0,4]);
 assert.deepEqual(s.bonus,[0,10],'Beshara +10 and previous bonus reversed');
 assert.deepEqual(s.scores,[0,14]);
});
test('Game32: 500 seeded full 36-card-play matches, independent capture and complete scores',{timeout:360000},()=>{
 let matches=0,moves=0,sweeps=0,reloads=0,chains=0,maysas=0;
 for(let seed=1;seed<=500;seed++){
  const rand=seeded((seed*1000009+32)>>>0);
  let s=R.create({rand}),steps=0;
  physical(s);
  for(;steps<40&&s.phase!=='over';steps++){
   const p=s.turn,card=s.hands[p][0],before=s.table.map(c=>({...c}));
   assert.deepEqual(R.legal(s,p).sort(),s.hands[p].map(c=>c.id).sort());
   assert.deepEqual(R.capture(s,card).sort(),independentCapture(before,card));
   const prevMoves=s.moves;
   const prevHands=s.hands.map(h=>h.length),priorStock=s.stock.length;
   R.bot(s,rand);
   physical(s);
   assert.equal(s.moves,prevMoves+1);
   assert.equal(s.turn,1-p);
   if(s.phase==='play'){
    const replenished=prevHands[p]===1&&prevHands[1-p]===0&&priorStock>=6;
    if(replenished){
     assert.deepEqual(s.hands.map(h=>h.length),[3,3],
       'after both players spend 3 cards the dealer deals 3 new to each');
     assert.equal(s.stock.length,priorStock-6);
    }else{
     assert.equal(s.hands[p].length,prevHands[p]-1);
     assert.equal(s.hands[1-p].length,prevHands[1-p]);
    }
   }
   if(s.last.picked.length&&s.table.length===0)sweeps++;
   if(s.last.bonus>=5)chains++;
   if(s.last.bonus===1)maysas++;
   moves++;
   if(steps%11===0){const txt=JSON.stringify(s);s=JSON.parse(txt);assert.equal(JSON.stringify(s),txt);reloads++;}
  }
  assert.equal(s.phase,'over','Ronda must finish exactly after all 40 cards seed '+seed);
  assert.equal(steps,36,'four table cards plus 36 played cards');
  assert.equal(s.moves,36);
  assert.equal(s.captured[0].length+s.captured[1].length,40,'last capturer receives leftover table cards');
  assert.deepEqual(s.scores,s.captured.map((x,p)=>x.length+s.bonus[p]));
  matches++;
 }
 assert.equal(matches,500);assert.equal(moves,18000);
 assert.ok(sweeps>0&&reloads>=1500);
 console.log(JSON.stringify({game:32,matches,moves,sweeps,reloads,chains,maysas}));
});
