'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {harness}=require('./harness.cjs');
const css=fs.readFileSync('src/styles.css','utf8');
function start(id){
 const h=harness();h.click('[data-page="library"]');h.click('[data-launch="'+id+'"]');return h;
}

test('all supported Trix variants and Bent use the shared compact, external doubling marker',()=>{
 for(const key of [
  'trix','trix-partner','trix-complex','trix-complex-partner',
  'complex-cc','cc-partner','kasra','kasra-partner','bent'
 ]){
  const h=start(key);
  assert.ok(h.document.querySelector('[data-page="library"]')===null || h.document.querySelector('.play-surface'),key+' opens table');
  assert.deepEqual(h.errors,[],key+' render');
 }
 assert.match(css,/owner polish: compact markers above cards/);
 assert.match(css,/\.playing-card\.trix-card-doubled>\.trix-double-mark/);
 assert.match(css,/\.hand\.trix-doubling-hand>\.playing-card>\.trix-double-pick-mark/);
 assert.match(css,/\.penalty-doubling-hand>\.playing-card>\.trix-double-pick-mark/);
 assert.match(css,/top:-13px!important/);
 assert.match(css,/left:50%!important/);
 assert.match(css,/right:auto!important/);
 assert.match(css,/width:22px!important/);
 assert.match(css,/padding-top:33px!important/);
});

test('last trick remains seat-mapped and readable in four-seat and six-seat versions',()=>{
 for(const [id,count] of [['trix-complex',4],['tarneeb',4],['bent',4],['kout6',6]]){
  const h=start(id);
  h.eval(`(()=>{
   const s=active.state;
   s.lastTrick=Array.from({length:${count}},(_,p)=>({p,card:{id:'S'+(p+2),s:'S',r:p+2}}));
   s.lastTrickWinner=${count}-1;render();
  })()`);
  const panel=h.document.querySelector('[data-last-trick-panel]');
  assert.ok(panel,id+' panel');
  assert.equal(panel.querySelectorAll('[data-last-trick-card]').length,count);
  assert.equal(panel.querySelector('[data-last-trick-layout]').getAttribute('data-last-trick-layout'),String(count));
  assert.ok(panel.querySelector('[data-last-trick-seat="'+(count-1)+'"].last-trick-winning-seat'));
  assert.ok(panel.querySelectorAll('[data-private-card]').length===0);
  assert.deepEqual(h.errors,[],id);
 }
 assert.match(css,/\.last-trick-panel\s*\{[^}]*width:183px/);
 assert.match(css,/grid-template-rows:repeat\(3,55px\)/);
 assert.match(css,/\.last-trick-winning-seat>\.playing-card/);
 assert.match(css,/padding-top:222px!important/);
});

test('results distinguish round, win, loss, draw while retaining legal score actions',()=>{
 for(const id of ['tarneeb','400','trix-complex','trix-complex-partner','bent','baloot','kout6']){
  const h=start(id);
  for(const [phase,draw,winners,outcome] of [
   ['roundEnd',false,[],'round'],
   ['over',false,[0],'win'],
   ['over',false,[1],'loss'],
   ['over',true,[],'draw']
  ]){
   h.eval(`(()=>{const s=active.state;s.phase='${phase}';s.draw=${draw};s.winners=${JSON.stringify(winners)};render()})()`);
   const el=h.document.querySelector('.result-panel');
   assert.ok(el,id+': '+outcome+' panel');
   assert.equal(el.getAttribute('data-result-outcome'),outcome,id+' outcome');
   assert.ok(el.querySelector('.result-eyebrow')?.textContent.trim());
   assert.ok(el.querySelector('h2')?.textContent.trim());
   const action=el.querySelector('[data-action="next-round"],[data-new-game]');
   assert.ok(action,id+' actionable result');
   if(phase==='roundEnd')assert.ok(el.querySelector('[data-action="next-round"]'));
  }
  assert.deepEqual(h.errors,[],id);
 }
 assert.match(css,/Unified round\/game results/);
 assert.match(css,/\.result-panel\[data-result-outcome="win"\]/);
 assert.match(css,/\.result-panel\[data-result-outcome="draw"\]/);
 assert.match(css,/\.result-panel\s+\.result-scores/);
 assert.match(css,/font-variant-numeric:tabular-nums/);
});
