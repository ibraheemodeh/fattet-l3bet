'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Spider=require('../src/engines/spider');
const START=1_000_000;
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const cards=s=>[...s.stock,...s.tableau.flat(),...s.completed.flat()];
const value=c=>c.r===14?1:c.r;
function verify(s){
 assert.equal(s.kind,'spider');
 assert.equal(s.suits,1,'published Jawaker mode uses one suit');
 assert.equal(s.tableau.length,10);
 assert.ok(s.stock.length<=50&&s.stock.length%10===0);
 assert.ok(s.completed.length<=8);
 const list=cards(s),ids=list.map(c=>c.id);
 assert.equal(list.length,104,'physical 104-card conservation');
 assert.equal(new Set(ids).size,104,'card IDs must stay unique');
 assert.equal(list.every(c=>c.s==='S'),true);
 for(let r=1;r<=13;r++)assert.equal(list.filter(c=>value(c)===r).length,8,'eight copies of rank '+r);
 for(const p of s.tableau)assert.equal(p.some((c,i)=>c.up&&p.slice(i+1).some(x=>!x.up)),false,'face-down card above face-up');
 for(const p of s.completed){
  assert.equal(p.length,13);
  for(let i=0;i<13;i++){assert.equal(p[i].up,true);assert.equal(value(p[i]),13-i);}
 }
 if(s.phase==='over')assert.ok(s.timedOut||s.finishedEarly||s.completed.length===8);
}
function independentMove(s,m){
 if(s.phase!=='play'||m.from===m.to)return false;
 const p=s.tableau[m.from],q=s.tableau[m.to];
 if(!p||!q||m.index<0||m.index>=p.length)return false;
 const seg=p.slice(m.index);
 if(!seg.every((c,i)=>c.up&&(!i||(c.s===seg[i-1].s&&value(c)===value(seg[i-1])-1))))return false;
 return !q.length||value(q.at(-1))===value(seg[0])+1;
}
test('Game48: 500 independently checked complete ten-minute Spider practice sessions',()=>{
 let moves=0,draws=0,reloads=0,undos=0,timeouts=0,finished=0;
 for(let seed=1;seed<=500;seed++){
  let s=Spider.create({variant:'jawaker-timed-practice',now:START,rand:seeded(480000+seed)});
  verify(s);
  assert.deepEqual(s.tableau.map(p=>p.length),[6,6,6,6,5,5,5,5,5,5]);
  assert.equal(s.stock.length,50);assert.equal(s.timeRemaining,600);
  for(let step=0;step<110&&s.phase==='play';step++){
   const now=START+(step+1)*1000,options=Spider.legal(s);
   for(const m of options)assert.ok(independentMove(s,m),'illegal move returned by engine');
   const exposing=options.find(m=>m.index===s.tableau[m.from].length-1&&m.index>0&&!s.tableau[m.from][m.index-1].up);
   if(exposing){Spider.move(s,exposing.from,exposing.index,exposing.to,now);moves++;}
   else if(s.stock.length>=10&&s.tableau.every(p=>p.length)){
    const before=s.stock.length;
    Spider.draw(s,now);draws++;assert.equal(s.stock.length,before-10);
   }else break;
   verify(s);
   if(seed%25===0&&step===1&&s.undos.length){
    const deadline=s.deadlineAt;
    Spider.undo(s,now+250);verify(s);undos++;
    assert.equal(s.deadlineAt,deadline,'undo cannot reset deadline');
   }
   if(seed%7===0&&step===2){s=JSON.parse(JSON.stringify(s));verify(s);reloads++;}
  }
  if(s.phase==='play')Spider.tick(s,START+600000);
  assert.equal(s.phase,'over');verify(s);
  if(s.timedOut){timeouts++;assert.equal(s.timeRemaining,0);}
  else {finished++;assert.equal(s.completed.length,8);}
  const frozen=JSON.stringify(s);
  Spider.tick(s,START+650000);Spider.stop(s,START+650000);
  assert.equal(JSON.stringify(s),frozen,'finished state mutated');
 }
 assert.ok(draws>=500,'stock draw must be exercised');
 assert.ok(moves>100,'legal moves must be exercised');
 assert.equal(timeouts+finished,500);
 console.log(JSON.stringify({game:48,completeTimedSessions:500,moves,draws,undos,reloads,timeouts,finished}));
});
test('Game48: no post-timeout foundation completion',()=>{
 const s=Spider.create({variant:'jawaker-timed-practice',now:START,rand:seeded(480999)});
 s.tableau=[Array.from({length:13},(_,i)=>({id:'prepared-'+i,s:'S',r:i===12?14:13-i,up:true})),...Array.from({length:9},()=>[])];
 s.completed=[];
 Spider.tick(s,START+600000);
 const frozen=JSON.stringify(s);
 Spider.finish(s);
 assert.equal(JSON.stringify(s),frozen);
});
test('Game48: forbid empty-column deals and illegal movement',()=>{
 const s=Spider.create({variant:'jawaker-timed-practice',now:START,rand:seeded(481001)});
 assert.throws(()=>Spider.move(s,0,0,0,START),/انقل/);
 assert.equal(s.undos.length,0);
 s.tableau[9].push(...s.tableau[0].splice(0));
 const frozen=JSON.stringify(s);
 assert.throws(()=>Spider.draw(s,START),/املأ الأعمدة/);
 assert.equal(JSON.stringify(s),frozen);
 assert.equal(cards(s).length,104);
 assert.equal(new Set(cards(s).map(c=>c.id)).size,104);
});
