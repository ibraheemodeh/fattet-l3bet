'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Mines}=require('../src/engines/puzzles');
const C=require('../src/engines/cards');
const START=1_000_000;
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const copy=s=>JSON.parse(JSON.stringify(s));
function adjacent(i){
 const x=i%10,y=Math.floor(i/10),result=[];
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  const xx=x+dx,yy=y+dy;
  if((dx||dy)&&xx>=0&&xx<10&&yy>=0&&yy<25)result.push(yy*10+xx);
 }
 return result;
}
function oracle(s){
 assert.equal(s.width,10);assert.equal(s.height,25);assert.equal(s.bombs,40);
 assert.equal(s.cells.length,250);assert.equal(s.variant,'jawaker-timed-practice');
 assert.ok(Number.isInteger(s.timeRemaining)&&s.timeRemaining>=0&&s.timeRemaining<=300);
 assert.ok(s.lives>=0&&s.lives<=3);
 const opened=s.cells.filter(c=>c.open&&!c.mine).length;
 const hits=s.cells.filter(c=>c.open&&c.mine).length;
 assert.equal(opened,s.opened,'duplicate safe score/open');
 assert.equal(hits,s.hits,'mine hit tally');
 assert.equal(s.score,opened*10-hits*100,'independently calculated score');
 assert.equal(s.lives,3-hits);
 if(s.started){
  assert.equal(s.cells.filter(c=>c.mine).length,40,'mine conservation');
  for(let i=0;i<250;i++)assert.equal(s.cells[i].n,adjacent(i).filter(j=>s.cells[j].mine).length,'number square '+i);
 }
 if(s.phase==='over'){
  assert.equal(s.totalScore,s.score+s.timeBonus);
  if(s.timedOut)assert.equal(s.timeBonus,0);
  if(s.winners?.includes(0))assert.equal(opened,210);
 }
}
test('Game50: 500 seeded full five-minute solo sessions with independent 250-cell point oracle',()=>{
 const original=C.shuffle;let timeouts=0,lifeExits=0,solved=0,opens=0,flags=0,saves=0;
 try{
  for(let seed=1;seed<=500;seed++){
   const random=seeded(500000+seed*719);
   C.shuffle=array=>original(array,seeded(500001+seed*739));
   let s=Mines.create({variant:'jawaker-timed-practice',now:START});
   oracle(s);
   const startSquare=(seed*31)%250;
   Mines.open(s,startSquare,START+1000);
   assert.equal(s.cells.filter(c=>c.mine).length,40);
   assert.ok([startSquare,...adjacent(startSquare)].every(i=>!s.cells[i].mine));
   oracle(s);opens++;
   for(let step=0;step<22&&s.phase==='play';step++){
    let mine=(seed%2===0&&step%4===0);
    let candidates=s.cells.flatMap((c,i)=>c.mine===mine&&!c.open&&!c.flag?[i]:[]);
    if(!candidates.length)break;
    const index=candidates[Math.floor(random()*candidates.length)];
    if(step%7===3){
     Mines.flag(s,index,START+(step+2)*1000);flags++;
     assert.equal(s.cells[index].flag,true);
     Mines.open(s,index,START+(step+2)*1000);
     assert.equal(s.cells[index].flag,true,'flagged square was opened');
     Mines.flag(s,index,START+(step+2)*1000);flags++;
    }
    Mines.open(s,index,START+(step+2)*1000);
    opens++;oracle(s);
    if(step%8===5){s=copy(s);oracle(s);saves++;}
   }
   if(s.phase==='play')Mines.tick(s,START+300000);
   assert.equal(s.phase,'over');oracle(s);
   if(s.timedOut)timeouts++;
   else if(s.lives===0)lifeExits++;
   else if(s.winners?.includes(0))solved++;
   else throw Error('unsupported terminal condition '+seed);
   const final=JSON.stringify(s);
   Mines.open(s,1,START+301000);Mines.flag(s,2,START+301000);
   Mines.chord(s,3,START+301000);Mines.finish(s,START+301000);
   assert.equal(JSON.stringify(s),final,'terminal state mutated at seed '+seed);
  }
 }finally{C.shuffle=original;}
 assert.equal(timeouts+lifeExits+solved,500);
 assert.ok(lifeExits>0&&timeouts>0&&opens>3000);
 console.log(JSON.stringify({game:50,sessions:500,timeouts,lifeExits,solved,opens,flags,saves}));
});
test('Game50: remaining-time bonus is awarded once, including three-mine life loss',()=>{
 const s=Mines.create({variant:'jawaker-timed-practice',now:START});
 s.started=true;
 for(let i=0;i<40;i++)s.cells[i].mine=true;
 for(const i of [0,1,2])Mines.open(s,i,START+120000);
 assert.equal(s.hits,3);assert.equal(s.lives,0);
 assert.equal(s.score,-300);assert.equal(s.phase,'over');
 assert.equal(s.timeRemaining,180);assert.equal(s.timeBonus,180);
 assert.equal(s.totalScore,-120);
 const frozen=JSON.stringify(s);
 Mines.tick(s,START+280000);Mines.finish(s,START+280000);
 assert.equal(JSON.stringify(s),frozen);
});
