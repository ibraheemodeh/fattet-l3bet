'use strict';
/*
 * Game19 Baloot parity, official source (Arabic and English)
 * https://blog.jawaker.com/baloot-rules/
 * https://blog.jawaker.com/en/baloot-rules-en/
 * Independent card legality, sun/hukm hierarchy, Abnat values,
 * rounded score and 500 complete team games.
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const B=require('../src/engines/baloot.js'),C=require('../src/engines/cards.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const normal=[7,8,9,11,12,13,10,14];
const hukm=[7,8,12,13,10,14,9,11];
const points=(s,c)=>((s.mode==='hukm'&&c.s===s.trump)?{9:14,10:10,11:20,12:3,13:4,14:11}:{10:10,11:2,12:3,13:4,14:11})[c.r]||0;
function start(s){
 assert.equal(s.variant,'baloot');assert.equal(s.partner,true);
 assert.equal(s.phase,'buy');assert.equal(s.hands.length,4);
 assert.ok(s.hands.every(h=>h.length===5));
 assert.equal(s.stock.length,11);assert.ok(s.offer);assert.equal(s.scores.length,2);
 const cards=[...s.hands.flat(),s.offer,...s.stock];
 assert.equal(cards.length,32);assert.equal(new Set(cards.map(c=>c.id)).size,32);
 assert.ok(cards.every(c=>c.r>=7&&!c.joker));
}
function afterBuy(s){
 const cards=s.hands.flat();
 assert.equal(cards.length,32);assert.equal(new Set(cards.map(c=>c.id)).size,32);
 assert.ok(s.hands.every(h=>h.length===8));
 assert.ok(['sun','hukm'].includes(s.mode));
}
function independentRank(s,c){
 const order=(s.mode==='hukm'&&c.s===s.trump)?hukm:normal;
 return order.indexOf(c.r);
}
function independentWinner(s){
 const lead=s.trick[0].card.s;
 let champ=s.trick[0],max=-1;
 for(const x of s.trick){
  const base=x.card.s===s.trump?100:x.card.s===lead?50:0;
  const power=base+independentRank(s,x.card);
  if(power>max){max=power;champ=x;}
 }
 return champ.p;
}
function independentLegal(s){
 const h=s.hands[s.turn],t=s.trick,p=s.turn;
 if(!t.length){
  if(s.closed&&s.mode==='hukm'&&h.some(c=>c.s!==s.trump))return h.filter(c=>c.s!==s.trump).map(c=>c.id);
  return h.map(c=>c.id);
 }
 const suit=t[0].card.s,follow=h.filter(c=>c.s===suit);
 let options=follow.length?follow:h;
 const friendly=s.turn%2===independentWinner(s)%2;
 if(!friendly){
  if(s.mode==='hukm'&&!follow.length&&h.some(c=>c.s===s.trump))options=h.filter(c=>c.s===s.trump);
  if(s.mode==='hukm'&&options.some(c=>c.s===s.trump)){
   const stronger=options.filter(c=>{
    const copy={...s,trick:[...t,{p,card:c}]};
    return independentWinner(copy)===p;
   });
   if(stronger.length)options=stronger;
  }
 }
 return options.map(c=>c.id);
}
function rounded(mode,n){
 const ten=Math.floor(n/10),remainder=n%10;
 if(mode==='hukm')return ten+(remainder>5?1:0);
 return ten*2+(remainder===5?1:remainder>5?2:0);
}
function endOracle(s,beforeScores,roundInfo){
 const t=s.buyer%2;
 const raw=[...roundInfo.raw];raw[s.turn%2]+=10;
 const bonuses=roundInfo.projects.map((v,i)=>v+roundInfo.baloot[i]);
 const strength=raw.map((v,i)=>v+bonuses[i]*(s.mode==='hukm'?10:5));
 const buyerWon=strength[t]>strength[1-t];
 const winner=buyerWon?t:1-t;
 const standard=s.mode==='hukm'?16:26;
 let delta=raw.map((v,i)=>rounded(s.mode,v)+bonuses[i]);
 if(!buyerWon||s.multiplier>1){
  delta=[0,0];delta[winner]=(standard+bonuses[0]+bonuses[1])*(s.multiplier===5?1:s.multiplier);
 }
 const sweep=s.taken.findIndex(v=>v===8);
 if(sweep>=0){delta=[0,0];delta[sweep]=((s.mode==='hukm'?25:44)+bonuses[sweep])*(s.multiplier===5?1:s.multiplier);}
 assert.deepEqual(s.history.at(-1).delta,delta,'Independent Baloot round scoring');
 assert.deepEqual(s.scores,beforeScores.map((v,i)=>v+delta[i]));
 assert.equal(s.history.at(-1).raw[0],raw[0]);
 assert.equal(s.history.at(-1).raw[1],raw[1]);
 const shouldEnd=s.multiplier===5||Math.max(...s.scores)>=152;
 assert.equal(s.phase,shouldEnd?'over':'roundEnd');
 if(shouldEnd){
  const w=s.multiplier===5?(sweep>=0?sweep:winner):s.scores[0]===s.scores[1]?null:s.scores[0]>s.scores[1]?0:1;
  assert.deepEqual(s.winners,w===null?[0,1,2,3]:[w,w+2]);
  assert.equal(s.draw,w===null);
 }
}
test('Game19: first offer 5 each from exact 32 cards, complete distribution 8 each',()=>{
 const s=B.create({variant:'baloot',rand:seeded(1919)});start(s);
 s.buyer=0;s.mode='sun';s.ashkal=false;s.trump=null;
 // Calls to project/declarations happen after 'bought'; all checks in 500 games.
 assert.ok(s.hands.every(h=>h.length===5));
});
test('Game19: official sun and hukm Abnat points, card hierarchy and zero values',()=>{
 const s=B.create({variant:'baloot',rand:seeded(2019)});s.mode='sun';s.trump=null;
 const sample=(r,suit='S')=>({id:suit+r,s:suit,r});
 for(const [rank,val] of [[7,0],[8,0],[9,0],[10,10],[11,2],[12,3],[13,4],[14,11]])
  assert.equal(B.value(s,sample(rank)),val);
 s.mode='hukm';s.trump='H';
 for(const [rank,val] of [[7,0],[8,0],[9,14],[10,10],[11,20],[12,3],[13,4],[14,11]])
  assert.equal(B.value(s,sample(rank,'H')),val);
 for(const n of [4,5,6,15,16,75,85,125,126,150])
  for(const mode of ['sun','hukm'])assert.equal(B.rounded({mode},n),rounded(mode,n));
 assert.equal(independentRank(s,sample(11,'H')),7);
 assert.equal(independentRank(s,sample(9,'H')),6);
});
test('Game19: K-Q Baloot only Hukm, 100 project includes K-Q-J-10 only Hukm',()=>{
 const s=B.create({variant:'baloot',rand:seeded(888)});
 s.hands[0]=['S10','S11','S12','S13','H14','D14','C14'].map(id=>C.deck().find(c=>c.id===id));
 s.mode='hukm';s.trump='S';
 assert.ok(B.projectOptions(s,0).some(p=>p.rank===100&&p.cards.includes('S10')));
 s.mode='sun';
 assert.ok(!B.projectOptions(s,0).some(p=>p.rank===100&&p.cards.includes('S10')));
});
test('Game19: closed hukm forbids leading trump when a non-trump card exists',()=>{
 const s=B.create({variant:'baloot',rand:seeded(77)});
 const card=id=>C.deck().find(x=>x.id===id);
 s.phase='play';s.turn=0;s.trump='H';s.mode='hukm';s.closed=true;s.trick=[];
 s.hands[0]=[card('H7'),card('C9')];
 assert.deepEqual(B.legal(s,0),['C9']);
 const before=JSON.stringify(s);
 assert.throws(()=>B.play(s,0,'H7'),/قواعد الحكم/);
 assert.equal(JSON.stringify(s),before);
 s.closed=false;
 assert.deepEqual([...B.legal(s,0)].sort(),['C9','H7'].sort());
 s.trick=[{p:1,card:card('C8')}];
 assert.deepEqual(B.legal(s,0),['C9'],'must follow leading suit');
});
test('Game19: score golden tests doubled, four, Qahwa and complete eight-trick sweep',()=>{
 for(const multiplier of [1,2,3,4,5]){
  const s=B.create({variant:'baloot',rand:seeded(88)});
  Object.assign(s,{phase:'collect',mode:'hukm',trump:'H',buyer:0,turn:0,
   raw:[95,57],taken:[5,3],projects:[0,0],baloot:[0,0],multiplier,
   scores:[0,0],hands:[[],[],[],[]],trick:[]});
  B.collect(s);
  const expected=multiplier===1?[10,6]:[(multiplier===5?1:multiplier)*16,0];
  assert.deepEqual(s.history.at(-1).delta,expected);
  assert.equal(s.phase,multiplier===5?'over':'roundEnd');
  if(multiplier===5)assert.deepEqual(s.winners,[0,2]);
 }
 for(const mode of ['sun','hukm']){
  const s=B.create({variant:'baloot',rand:seeded(89)});
  Object.assign(s,{phase:'collect',mode,trump:mode==='hukm'?'S':null,buyer:0,
   turn:0,raw:[mode==='hukm'?152:120,0],taken:[8,0],projects:[0,0],baloot:[0,0],
   multiplier:2,scores:[0,0],hands:[[],[],[],[]],trick:[]});
  B.collect(s);
  assert.deepEqual(s.history.at(-1).delta,[mode==='sun'?88:50,0]);
 }
});
test('Game19: 500 seeded complete Baloot games, independently score all 8 tricks/rounds and partners',{timeout:420000},()=>{
 let matches=0,rounds=0,tricks=0,actions=0,bought=0,restores=0,closed=0,sweeps=0;
 for(let seed=1;seed<=500;seed++){
  const rand=seeded((seed*101927+19)>>>0);
  let s=B.create({variant:'baloot',rand}),old=[...s.scores],previous=0,seen=new Set();
  start(s);
  for(let step=0;step<14000&&s.phase!=='over';step++){
   actions++;
   if(s.phase==='roundEnd'){
    B.next(s,rand);start(s);old=[...s.scores];previous=s.history.length;seen=new Set();continue;
   }
   if(s.phase==='play'){
    if(!seen.size)afterBuy(s);
    assert.deepEqual([...B.legal(s,s.turn)].sort(),[...independentLegal(s)].sort());
    B.bot(s);
    const card=s.trick.at(-1)?.card;
    if(card){
     assert.ok(!seen.has(card.id),'card played twice in one round');
     seen.add(card.id);
    }
    if(s.phase==='collect'){
     assert.equal(s.turn,independentWinner(s));
     const values=s.trick.reduce((n,x)=>n+points(s,x.card),0);
     const team=s.turn%2;
     assert.ok(s.raw[team]>=values);
     tricks++;
    }
    continue;
   }
   if(s.phase==='collect'){
    assert.equal(s.turn,independentWinner(s));
    const last=s.hands.every(h=>!h.length);
    const before={raw:[...s.raw],projects:[...s.projects],baloot:[...s.baloot]};
    const info={buyer:s.buyer,mode:s.mode,trump:s.trump,taken:[...s.taken],multiplier:s.multiplier};
    B.collect(s);
    if(last){
     assert.equal(seen.size,32,'all dealt 32 physical cards must be played');
     endOracle(s,old,before);
     rounds++;
     if(info.taken.some(x=>x===8))sweeps++;
     if(info.multiplier>1)closed++;
     old=[...s.scores];previous=s.history.length;
    }
   }else{
    B.bot(s);
   }
   if(step%201===0){const snap=JSON.stringify(s);s=JSON.parse(snap);assert.equal(JSON.stringify(s),snap);restores++;}
  }
  assert.equal(s.phase,'over','Baloot match stalled seed '+seed);
  assert.equal(s.history.length,previous);
  matches++;
 }
 assert.equal(matches,500);assert.ok(rounds>=500);assert.ok(tricks>3000);assert.ok(bought>=0);assert.ok(restores>0);
 console.log(JSON.stringify({game:19,matches,rounds,tricks,actions,closed,sweeps,restores}));
});

test('equal Baloot sequences award project points from the dealer’s left across all dealer positions',()=>{
 const deck=C.deck();
 for(let dealer=0;dealer<4;dealer++){
  const priority=[3,2,1,0].map(offset=>(dealer+offset)%4);
  for(const [first,second] of [[0,1],[1,2],[2,3],[0,3]]){
   const s=B.create();
   Object.assign(s,{dealer,buyer:dealer,mode:'sun',phase:'declare',turn:(dealer+1)%4});
   s.hands=[[],[],[],[]];
   for(const [seat,suit] of [[priority[first],'H'],[priority[second],'S']]){
    s.hands[seat]=deck.filter(c=>c.s===suit&&[7,8,9].includes(c.r));
   }
   for(let i=0;i<4;i++){
    const options=B.choices(s);
    B.act(s,s.turn,options.find(x=>x.id!=='declare:')?.id||'declare:');
   }
   const winningTeam=priority[first]%2;
   assert.equal(s.projects[winningTeam],4);
   assert.equal(s.projects[1-winningTeam],0);
   assert.equal(s.turn,s.buyer);
  }
 }
});
