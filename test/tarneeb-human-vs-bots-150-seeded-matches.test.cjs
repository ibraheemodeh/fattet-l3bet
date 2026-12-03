'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Tarneeb=require('../src/engines/tarneeb');

const seeded=n=>()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};

for(const target of [31,41,61]){
 test('Tarneeb: 50 complete human-strategy vs three bots matches, random dealer, target '+target,()=>{
  let humanCards=0,humanBids=0,humanPasses=0;
  for(let seed=1;seed<=50;seed++){
   const rand=seeded(target*72091+seed*931);
   let s=Tarneeb.create({target,randomDealer:true,rand}),steps=0,scored=0;
   while(s.phase!=='over'&&steps++<30000){
    const p=s.turn;
    if(s.phase==='roundEnd')Tarneeb.next(s,rand);
    else if(s.phase==='collect')Tarneeb.collect(s);
    else if(p===0){
     if(s.phase==='bid'){
      if(s.bid<7){Tarneeb.bid(s,0,7,rand);humanBids++;}
      else{Tarneeb.bid(s,0,null,rand);humanPasses++;}
     }else if(s.phase==='trump')Tarneeb.trump(s,0,'S');
     else if(s.phase==='play'){
      const cards=Tarneeb.legal(s,0);assert.ok(cards.length);
      Tarneeb.play(s,0,cards[0]);humanCards++;
     }else assert.fail('Unexpected human phase '+s.phase);
    }else Tarneeb.bot(s,rand);
    assert.ok(s.scores.every(Number.isFinite));
    assert.ok(s.turn>=0&&s.turn<=3);
    if(s.history.length>scored){
     const h=s.history.at(-1),team=h.bidder%2,rival=1-team,expected=[0,0],won=h.tricks[team];
     assert.equal(h.tricks[0]+h.tricks[1],13);
     assert.ok(Array.isArray(h.personalTricks)&&h.personalTricks.length===4);
     assert.equal(h.personalTricks[0]+h.personalTricks[2],h.tricks[0]);
     assert.equal(h.personalTricks[1]+h.personalTricks[3],h.tricks[1]);
     const sweep=t=>h.tricks[t]===13?
      (h.personalTricks.some((n,p)=>p%2===t&&n===13)?26:16):h.tricks[t];
     if(won>=h.bid)expected[team]=sweep(team);
     else{expected[team]=h.bid===13?-16:-h.bid;expected[rival]=sweep(rival);}
     assert.deepEqual(h.delta,expected);
     scored++;
    }
    if(steps%157===0){
     const state=JSON.parse(JSON.stringify(s));
     assert.deepEqual(state,s,'resume state diverged target='+target+' seed='+seed);
     s=state;
    }
   }
   assert.equal(s.phase,'over','human-strategy game stalled target '+target+' seed '+seed);
   assert.equal(s.winners.length,2);assert.ok(Math.max(...s.scores)>=target);
  }
  assert.ok(humanCards>0);assert.ok(humanBids>0);assert.ok(humanPasses>0);
 });
}
