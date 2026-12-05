'use strict';
/* Jawaker official Tito rules:
 * Arabic https://blog.jawaker.com/tito-rules/
 * English https://blog.jawaker.com/en/tito-rules-en/
 * Independent rank, follow/overtake, purchase priority, project eligibility,
 * abnat, 130 threshold, Kabout, 252 target, and full seeded-match oracle.
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const B=require('../src/engines/baloot');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const ORDER={7:0,8:1,12:2,13:3,10:4,14:5,9:6,11:7};
const ABNAT={7:0,8:0,12:3,13:4,10:10,14:11,9:14,11:20};
function winner(trick){
 const led=trick[0].card.s;let best=trick[0];
 for(const x of trick.slice(1))if(x.card.s===led&&ORDER[x.card.r]>ORDER[best.card.r])best=x;
 return best.p;
}
function legal(s){
 const h=s.hands[s.turn],t=s.trick;if(!t.length)return h.map(c=>c.id);
 const led=t[0].card.s,follow=h.filter(c=>c.s===led),opts=follow.length?follow:h;
 if(winner(t)%2!==s.turn%2){
  const higher=opts.filter(c=>winner([...t,{p:s.turn,card:c}])===s.turn);
  if(higher.length)return higher.map(c=>c.id);
 }
 return opts.map(c=>c.id);
}
function rounded(n){const q=Math.floor(n/10),r=n%10;return q*2+(r===4?1:r>4?2:0);}
function checkStart(s){
 assert.equal(s.kind,'baloot');assert.equal(s.variant,'tito');assert.equal(s.partner,true);
 assert.equal(s.phase,'buy');assert.deepEqual(s.hands.map(h=>h.length),[5,5,5,5]);
 const all=[...s.hands.flat(),s.offer,...s.stock];
 assert.equal(all.length,32);assert.equal(new Set(all.map(c=>c.id)).size,32);
 assert.ok(all.every(c=>c.r>=7&&!c.joker));
}
function checkBought(s){
 assert.equal(s.mode,'tito');assert.equal(s.trump,null);
 assert.deepEqual(s.hands.map(h=>h.length),[8,8,8,8]);assert.equal(s.stock.length,0);
 const all=s.hands.flat();assert.equal(all.length,32);assert.equal(new Set(all.map(c=>c.id)).size,32);
}
function independentDelta(s,raw){
 const bonus=s.projects.map((v,i)=>v+s.baloot[i]),team=s.buyer%2;
 const strength=raw.map((v,i)=>v+bonus[i]*5);
 const buyerWon=strength[team]>=strength[1-team],winner=buyerWon?team:1-team;
 let delta=raw.map((n,i)=>rounded(n)+bonus[i]);
 if(!buyerWon||s.multiplier>1){delta=[0,0];delta[winner]=(52+bonus.reduce((a,b)=>a+b,0))*(s.multiplier===5?1:s.multiplier);}
 const sweep=s.taken.findIndex(n=>n===8);
 if(sweep>=0){delta=[0,0];delta[sweep]=(88+bonus[sweep])*(s.multiplier===5?1:s.multiplier);}
 return {delta,winner};
}
test('Game45 Tito: 32-card deal, Tito outranks provisional Hukm and Sun',()=>{
 const s=B.create({variant:'tito',rand:seeded(4501)});checkStart(s);
 assert.ok(B.choices(s,s.turn).some(x=>x.id==='buy:tito'));
 B.act(s,0,'buy:hukm:'+s.offer.s);assert.equal(s.mode,'hukm');assert.equal(s.phase,'buy');
 assert.ok(B.choices(s,1).some(x=>x.id==='buy:sun'));
 B.act(s,1,'buy:sun');assert.equal(s.mode,'sun');
 assert.ok(B.choices(s,2).some(x=>x.id==='buy:tito'));
 B.act(s,2,'buy:tito');checkBought(s);assert.equal(s.buyer,2);
});
test('Game45 Tito: Tito can supersede a provisional Sun buy and second round has no Ashkal',()=>{
 const s=B.create({variant:'tito',rand:seeded(4502)});
 B.act(s,0,'buy:sun');assert.equal(s.mode,'sun');
 assert.ok(B.choices(s,1).some(x=>x.id==='buy:tito'));
 B.act(s,1,'buy:tito');assert.equal(s.mode,'tito');assert.equal(s.buyer,1);
 const q=B.create({variant:'tito',rand:seeded(4503)});
 for(let i=0;i<4;i++){if(q.turn===3)assert.ok(B.choices(q,q.turn).some(x=>x.id==='buy:ashkal'));B.act(q,q.turn,'pass');}
 assert.equal(q.buyRound,2);
 for(let i=0;i<4;i++){assert.ok(!B.choices(q,q.turn).some(x=>x.id==='buy:ashkal'));B.act(q,q.turn,'pass');}
});
test('Game45 Tito: only open doubles are offered at every multiplier step',()=>{
 const s=B.create({variant:'tito',rand:seeded(4504)});
 Object.assign(s,{phase:'double',mode:'tito',buyer:0,turn:1,multiplier:1,closed:false});
 for(const p of [1,0,1]){
  const ids=B.choices(s,p).map(x=>x.id);
  assert.ok(ids.includes('double:open'));assert.ok(ids.includes('double:no'));
  assert.ok(!ids.includes('double:closed'));
  assert.throws(()=>B.act(s,p,'double:closed'));
  B.act(s,p,'double:open');assert.equal(s.closed,false);
 }
 assert.equal(s.multiplier,4);
});
test('Game45 Tito: 500/600 projects belong only to the buying partnership',()=>{
 const c=(s,r)=>({id:s+r,s,r}),nine=['S','H','D','C'].map(s=>c(s,9)),jack=['S','H','D','C'].map(s=>c(s,11));
 const state={variant:'tito',mode:'tito',buyer:0,hands:[nine,jack,jack,nine]};
 assert.ok(B.projectOptions(state,0).some(x=>x.points===50&&x.cards.length===4),'buyer declares 500 with all four 9s');
 assert.ok(B.projectOptions(state,2).some(x=>x.points===60&&x.cards.length===4),'buyer partner declares 600 with all four Jacks');
 assert.ok(!B.projectOptions(state,1).some(x=>[50,60].includes(x.points)),'opponent with Jacks cannot declare 600');
 assert.ok(!B.projectOptions(state,3).some(x=>[50,60].includes(x.points)),'opponent with 9s cannot declare 500');
});
test('Game45 Tito: published rank order, no trump cuts, follow suit and mandatory overtake only against opponents',()=>{
 const c=(s,r)=>({id:s+r,s,r}),s=B.create({variant:'tito',rand:seeded(4505)});
 Object.assign(s,{phase:'play',mode:'tito',trump:null,closed:false,turn:1,
  trick:[{p:0,card:c('H',7)}],hands:[[],[c('H',8),c('H',11),c('S',11)],[],[]]});
 assert.deepEqual(B.legal(s,1),['H8','H11'],'must play a higher led-suit card when available');
 assert.equal(B.win(s,[{p:0,card:c('H',7)},{p:1,card:c('S',11)}]),0,'off-suit Jack cannot cut a Tito trick');
 s.turn=2;s.trick=[{p:0,card:c('H',11)},{p:1,card:c('H',9)}];s.hands[2]=[c('H',7),c('H',8)];
 assert.equal(B.win(s),0,'highest card is partner');
 assert.deepEqual(B.legal(s,2),['H7','H8'],'do not force overtake of partner');
 const cards=[7,8,12,13,10,14,9,11].map(r=>c('S',r));
 assert.equal(B.win(s,cards.map((card,p)=>({p,card}))),7,'Jack is highest in Tito');
 for(const [r,v] of Object.entries(ABNAT))assert.equal(B.value({mode:'tito',trump:null},c('D',Number(r))),v);
});
test('Game45 Tito: 129/129 does not break; 130 abnat does, Kabout=88, target=252',()=>{
 const state=(raw,taken,turn,scores=[0,0])=>{
  const s=B.create({variant:'tito',rand:seeded(4506)});
  Object.assign(s,{phase:'collect',mode:'tito',trump:null,buyer:0,turn,raw:[...raw],taken:[...taken],
   projects:[0,0],baloot:[0,0],multiplier:1,scores:[...scores],hands:[[],[],[],[]],trick:[],history:[]});
  return s;
 };
 const tie=state([129,119],[4,4],1);B.end(tie);
 assert.deepEqual(tie.history.at(-1).raw,[129,129]);
 assert.deepEqual(tie.history.at(-1).delta,[26,26],'non-buyer needs 130; 129 does not break');
 const broken=state([128,120],[4,4],1);B.end(broken);
 assert.deepEqual(broken.history.at(-1).raw,[128,130]);
 assert.deepEqual(broken.history.at(-1).delta,[0,52]);
 const kabout=state([0,0],[8,0],0);B.end(kabout);
 assert.deepEqual(kabout.history.at(-1).delta,[88,0]);
 const target=state([129,119],[4,4],1,[226,0]);B.end(target);
 assert.equal(target.phase,'over');assert.equal(target.scores[0],252);assert.deepEqual(target.winners,[0,2]);
});
test('Game45 Tito: 500 complete seeded matches, independent legal-card/trick/abnat/score oracle',{timeout:600000},()=>{
 let matches=0,rounds=0,tricks=0,actions=0,titoContracts=0,restores=0,special500=0,special600=0;
 for(let seed=1;seed<=500;seed++){
  const rand=seeded((Math.imul(seed,1000003)+45)>>>0);
  let s=B.create({variant:'tito',rand}),indRaw=[0,0],steps=0;
  checkStart(s);
  while(s.phase!=='over'&&steps<20000){
   steps++;actions++;
   if(steps%37===0){const snap=JSON.stringify(s);s=JSON.parse(snap);assert.equal(JSON.stringify(s),snap);restores++;}
   if(s.phase==='roundEnd'){
    const dealer=s.dealer;B.next(s,rand);assert.equal(s.dealer,(dealer+1)%4);
    indRaw=[0,0];continue;
   }
   if(s.phase==='buy'){
    assert.ok(B.choices(s,s.turn).some(x=>x.id==='buy:tito'));
    B.act(s,s.turn,'buy:tito');checkBought(s);titoContracts++;continue;
   }
   if(s.phase==='play'){
    assert.deepEqual([...B.legal(s,s.turn)].sort(),[...legal(s)].sort(),'Tito legal-card oracle seed '+seed);
    B.bot(s,rand);
    if(s.phase==='collect'){
     const w=winner(s.trick);assert.equal(s.turn,w,'Tito trick winner seed '+seed);
     const val=s.trick.reduce((n,x)=>n+ABNAT[x.card.r],0);indRaw[w%2]+=val;
     assert.deepEqual(s.raw,indRaw,'Tito abnat accumulation seed '+seed);tricks++;
    }
    continue;
   }
   if(s.phase==='collect'){
    const last=s.hands.every(h=>h.length===0);
    if(last)indRaw[s.turn%2]+=10;
    const before=[...s.scores],raw=[...indRaw];
    B.collect(s);
    if(last){
     assert.equal(s.mode,'tito');assert.deepEqual(s.raw,raw);
     assert.equal(raw[0]+raw[1],258,'258 total Tito abnat including ground card');
     assert.equal(s.taken[0]+s.taken[1],8);
     for(let p=0;p<4;p++)for(const x of s.declarations[p]||[]){
      if(x.points===50){assert.equal(p%2,s.buyer%2);special500++;}
      if(x.points===60){assert.equal(p%2,s.buyer%2);special600++;}
     }
     const expected=independentDelta(s,raw);
     assert.deepEqual(s.history.at(-1).delta,expected.delta,'Tito round score seed '+seed);
     assert.deepEqual(s.scores,before.map((v,i)=>v+expected.delta[i]));
     rounds++;
     assert.equal(s.phase,Math.max(...s.scores)>=252?'over':'roundEnd');
     if(s.phase==='over'){
      const w=s.scores[0]===s.scores[1]?null:s.scores[0]>s.scores[1]?0:1;
      assert.deepEqual(s.winners,w===null?[0,1,2,3]:[w,w+2]);
     }
    }
    continue;
   }
   if(s.phase==='double'){
    const ids=B.choices(s,s.turn).map(x=>x.id);
    assert.ok(ids.includes('double:no'));assert.ok(ids.includes('double:open'));
    assert.ok(!ids.includes('double:closed'));
   }
   B.bot(s,rand);
   if(s.phase==='play'&&s.mode==='tito'){
    for(let p=0;p<4;p++)for(const x of s.declarations[p]||[])if([50,60].includes(x.points))assert.equal(p%2,s.buyer%2);
   }
  }
  assert.equal(s.phase,'over','Tito match stalled seed '+seed);
  assert.ok(s.history.length>=1);matches++;
 }
 assert.equal(matches,500);assert.equal(titoContracts,rounds);
 assert.ok(rounds>=500);assert.equal(tricks,rounds*8);assert.ok(actions>rounds*32);assert.ok(restores>300);
 console.log(JSON.stringify({game:45,matches,rounds,tricks,actions,titoContracts,restores,special500,special600}));
});
