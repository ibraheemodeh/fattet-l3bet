'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {harness}=require('./harness.cjs');
const Trix=require('../src/engines/trix.js');

function open(id){
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="'+id+'"]');
 return h;
}
function counters(h){
 return [...h.document.querySelectorAll('[data-seat-counter]')]
  .sort((a,b)=>Number(a.getAttribute('data-seat-counter'))-Number(b.getAttribute('data-seat-counter')));
}

test('standard card and domino tables place one live progress chip beside each player, not in the name',()=>{
 for(const id of ['tarneeb','400','syrian','trix','trix-partner','sevens','oldmaid','domino','domino-partner']){
  const h=open(id),s=h.state(),chips=counters(h);
  assert.equal(chips.length,s.hands.length,id+' counter count');
  assert.deepEqual(chips.map(c=>+c.getAttribute('data-seat-counter')),Array.from({length:s.hands.length},(_,i)=>i),id+' seat indices');
  assert.equal(h.document.querySelector('.player-details [data-seat-counter]'),null,id+' counter inside name');
  for(const chip of chips){
   assert.ok(chip.getAttribute('aria-label')?.length>0,id+' inaccessible counter');
   assert.ok(chip.querySelector('strong'),id+' missing counter value');
  }
  assert.deepEqual(h.errors,[],id);
 }
});

test('expanded trick-taking tables display one live completed-trick count per player',()=>{
 for(const id of ['kout4','kout6','egyptian','estimation','batak','baloot','tito','leekha','bent']){
  const h=open(id),s=h.state(),chips=counters(h);
  assert.equal(chips.length,s.hands.length,id+' expanded counter count');
  assert.ok(chips.every(c=>/أكلات/.test(c.getAttribute('aria-label')||'')),id+' missing trick label');
  assert.ok(chips.every(c=>c.closest('.seat-chip')!==null),id+' chip not next to player');
  assert.deepEqual(h.errors,[],id);
 }
});

test('Tarneeb: all four players show personal tricks; bidder also sees team total / target',()=>{
 const h=open('tarneeb');
 h.eval("active.state.bidder=0;active.state.bid=7;active.state.phase='play';active.state.tricks=[7,1];active.state.personalTricks=[4,1,3,0];render()");
 const chips=counters(h);
 assert.deepEqual(chips.map(x=>x.getAttribute('data-met')),['true','false','false','false']);
 assert.match(chips[0].textContent,/4/);
 assert.match(chips[0].textContent,/7 \/ 7/);
 assert.deepEqual(chips.slice(1).map(x=>x.querySelector('strong').textContent),['1','3','0']);
 assert.deepEqual(h.errors,[]);
});

test('Trix: count only actual collected tricks, reset for the next round; show cards on sequence',()=>{
 const s=Trix.create({variant:'trix'});
 assert.deepEqual(s.personalTricks,[0,0,0,0]);
 Trix.choose(s,s.turn,'tricks');
 for(let n=0;n<4;n++){
  const p=s.turn;
  Trix.play(s,p,Trix.legal(s,p)[0]);
 }
 assert.equal(s.taken,1);
 assert.equal(s.personalTricks.reduce((x,y)=>x+y,0),1);
 const h=open('trix');
 h.eval("active.state.delta=[-15,0,-25,0];active.state.contract='tricks';active.state.personalTricks=[1,2,3,4];render()");
 assert.deepEqual(counters(h).map(c=>c.querySelector('strong').textContent),['-15','0','-25','0'],'round points are not replaced by tricks');
 assert.deepEqual(counters(h).map(c=>c.querySelector('[data-trix-tricks] b')?.textContent),['1','2','3','4'],'separate personal trick totals');
 assert.ok(counters(h).every(c=>/أكلات/.test(c.getAttribute('aria-label'))),'tricks are announced accessibly');
 h.eval("active.state.contract='sequence';render()");
 assert.ok(counters(h).every(c=>/أوراق/.test(c.getAttribute('aria-label'))));
 assert.equal(h.document.querySelectorAll('[data-trix-tricks]').length,0,'sequence rounds must not claim tricks');
 h.eval("delete active.state.personalTricks;active.state.contract='tricks';render()");
 assert.ok(counters(h).every(c=>/نقاط الجولة/.test(c.getAttribute('aria-label'))),'legacy game must not invent counts');
 assert.equal(h.document.querySelectorAll('[data-trix-tricks]').length,0,'legacy saves must not invent personal trick counts');
 assert.deepEqual(h.errors,[]);
});

test('shared trick counter CSS uses detached seat positioning, green success, and mobile sizes',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');
 assert.match(css,/Shared detached table-seat counters/);
 assert.match(css,/body\[data-page="game"\] \.felt-table > \.player > \.player-counter/);
 assert.match(css,/\.felt-table > \.player > \.player-counter\[data-met="true"\]/);
 assert.match(css,/\.seat-chip > \.player-counter\[data-met="true"\]/);
 assert.match(css,/@media \(max-width:650px\)/);
});

test('Baloot and Kout: team tricks and actually won personal tricks are different quantities',()=>{
 const B=require('../src/engines/baloot.js');
 const s=B.create();
 assert.deepEqual(s.personalTaken,[0,0,0,0]);
 s.phase='play';s.turn=0;s.trick=[];
 for(let i=0;i<4;i++){
  const p=s.turn,options=B.legal(s,p);
  assert.ok(options.length,'Baloot legal option absent');
  B.play(s,p,options[0]);
 }
 assert.equal(s.taken.reduce((a,b)=>a+b,0),1);
 assert.equal(s.personalTaken.reduce((a,b)=>a+b,0),1);
 const h=open('baloot');
 h.eval("active.state.taken=[2,2];active.state.personalTaken=[1,1,1,1];render()");
 assert.deepEqual(counters(h).map(x=>x.querySelector('strong')?.textContent),['2','2','2','2'],'team tally preserved');
 assert.deepEqual(counters(h).map(x=>x.querySelector('.seat-counter-extra b')?.textContent),['1','1','1','1'],'personal tricks visible');
 h.eval("delete active.state.personalTaken;render()");
 assert.equal(h.document.querySelectorAll('.seat-counter-extra').length,0,'old save must not invent individual winners');
 h.eval("createGame('kout4');active.state.taken=[2,1,1,0];render()");
 assert.deepEqual(counters(h).map(x=>x.querySelector('strong')?.textContent),['3','1','3','1']);
 assert.deepEqual(counters(h).map(x=>x.querySelector('.seat-counter-extra b')?.textContent),['2','1','1','0']);
 assert.deepEqual(h.errors,[]);
});
