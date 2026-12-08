'use strict';
// Game07: complete matches using DOM player controls, not direct UI state edits.
const test=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');
const expected=['king','queens','diamonds','tricks','sequence'];
function runFullMatch(seed,withReload){
 let h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="trix"]');
 let steps=0,interactions=0,chosen=0,doubled=0,loaded=false,themeChanged=false;
 let lastLength=0;
 while(steps++<2700){
  const s=h.state();
  if(s.phase==='over')break;
  assert.equal(s.variant,'trix');
  assert.ok(s.kingdom>=1&&s.kingdom<=4);
  assert.ok(s.history.length>=lastLength && s.history.length<=20);
  lastLength=s.history.length;
  if(withReload&&!loaded&&s.history.length>=6){
   const snap=JSON.stringify(s),clock=JSON.parse(h.storage.get('fattet-l3bet-v1')).active.game05TurnClock;
   h=harness(h.storage);
   h.click('[data-action="resume"]');
   assert.equal(JSON.stringify(h.state()),snap,'reload must preserve the entire ongoing deal');
   if(clock?.key&&h.state().turn===0&&['contract','double','play','sequence'].includes(h.state().phase))
    assert.equal(h.eval('game05TurnClock.key'),clock.key,'the real clock resumes on the same turn');
   loaded=true;
   continue;
  }
  if(!themeChanged&&s.history.length>=10){
   const snap=JSON.stringify(s);
   h.click('[data-action="room-themes"]');
   h.click('[data-room-theme="2"]');
   assert.equal(JSON.stringify(h.state()),snap,'switching theme must not change cards');
   themeChanged=true;
   continue;
  }
  if(s.phase==='roundEnd'||s.phase==='collect'||s.turn!==0){
   assert.ok(h.tick(),'automated turn, collect or kingdom transition must progress');
  }else if(s.phase==='contract'){
   const opts=[...h.document.querySelectorAll('button[data-contract]')];
   assert.equal(opts.length,s.remaining.length);
   // Pick distinct orders in every kingdom, not the engine's fixed first-choice fallback.
   const select=(seed+s.kingdom+s.history.length)%opts.length;
   h.click('button[data-contract="'+opts[select].dataset.contract+'"]');
   chosen++;interactions++;
  }else if(s.phase==='double'){
   const eligible=[...h.document.querySelectorAll('.hand [data-trix-double-card]')];
   if(eligible.length){
    const card=eligible[(seed+s.round)%eligible.length];
    h.click('[data-trix-double-card="'+card.dataset.trixDoubleCard+'"]');
    assert.equal(h.document.querySelector('.trix-double-selection-count')?.textContent?.includes('1'),true);
    doubled++;
   }
   h.click('[data-action="double"]');
   interactions++;
  }else if(s.phase==='play'||s.phase==='sequence'){
   const c=h.document.querySelector('.hand [data-card]:not([disabled])');
   if(c)h.click('.hand [data-card="'+c.dataset.card+'"]:not([disabled])');
   else{
    assert.equal(s.phase,'sequence','no card can be passed during a trick');
    h.click('button[data-action="pass"]');
   }
   interactions++;
  }else throw Error('Unexpected Game07 UI phase '+s.phase);
  assert.deepEqual(h.errors,[],'No JS errors allowed after each user action');
 }
 const s=h.state();
 assert.equal(s.phase,'over','must play all 20 deals without a dead-end');
 assert.equal(s.history.length,20);
 assert.equal(s.kingdom,4);
 assert.equal(chosen,5,'human gets to select five contracts in their own kingdom');
 assert.ok(interactions>=100);
 assert.ok(themeChanged);
 if(withReload)assert.ok(loaded);
 assert.deepEqual(s.history.reduce((acc,r)=>{
  acc[r.contract]=(acc[r.contract]||0)+1;return acc;
 },{}),{king:4,queens:4,diamonds:4,tricks:4,sequence:4});
 for(let i=0;i<4;i++)
  assert.deepEqual(s.history.slice(i*5,(i+1)*5).map(r=>r.contract).sort(),[...expected].sort());
 assert.equal(s.scores.reduce((a,b)=>a+b,0),0);
 const top=Math.max(...s.scores);
 assert.equal(s.draw,s.scores.filter(n=>n===top).length>1,'a solo draw only if top individuals tie');
 assert.deepEqual([...s.winners].sort(),s.scores.flatMap((v,p)=>v===top?[p]:[]).sort(),'top individual, not partner team');
 assert.ok(h.document.querySelector('[data-trix-kingdom-results] [data-solo-kingdom-player="2"]'));
 const saved=JSON.parse(h.storage.get('fattet-l3bet-v1'));
 assert.equal(saved.active.recorded,true,'record match only once');
 assert.equal(saved.records.filter(r=>r.id==='trix').length,1);
 assert.ok(h.document.querySelector('.result-panel'),'Final visible result screen');
 assert.equal(h.document.querySelectorAll('.result-panel .individual-scores>span').length,4,
  'game-over result must list four individual players, not two partner teams');
 assert.equal(h.document.querySelectorAll('.result-panel .score-team').length,0);
 assert.deepEqual(h.errors,[]);
 return {doubled,interactions};
}
test('Game07 full UI end-to-end: 4 matches x 20 human-driven deals, secret doubles, result and save',()=>{
 let doubles=0;
 for(const seed of [4,7,10,15]){
  const result=runFullMatch(seed,seed===7);
  doubles+=result.doubled;
 }
 assert.ok(doubles>0,'at least one real human double through the cards UI');
});
