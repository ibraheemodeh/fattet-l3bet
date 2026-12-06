'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {harness}=require('./harness.cjs');

function start(id){
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="'+id+'"]');
 return h;
}
const trickVariants=[
 'tarneeb','syrian','400','trix','trix-partner',
 'trix-complex','trix-complex-partner','complex-cc','cc-partner',
 'kasra','kasra-partner','baloot','tito','bent','leekha',
 'estimation','egyptian','batak','kout4','kout6'
];
for(const variant of trickVariants){
 test(variant+': a small public last-trick box reuses exactly the previously played cards and winning seat',()=>{
  const h=start(variant);
  assert.equal(h.document.querySelector('[data-last-trick-panel]'),null,'no empty fake history on a fresh deal');
  const played=h.eval(`(()=>{
    const s=active.state,E=ENGINES[s.kind];
    s.phase='play';s.turn=0;s.trick=[];
    if(s.kind==='trix')s.contract='tricks';
    if(s.kind==='tarneeb'){s.bidder=0;s.bid=7;s.trump='H';}
    if(s.kind==='auction'){s.bidder=0;s.bid=5;s.trump='H';}
    if(s.kind==='baloot'){s.mode='sun';s.trump='H';s.buyer=0;}
    const plays=[];
    for(let i=0;i<s.hands.length;i++){
      const p=s.turn,possible=E.legal(s,p);
      if(!possible.length)throw Error('no legal public card for seat '+p);
      const id=possible[0];plays.push({p,id});E.play(s,p,id);
    }
    if(s.phase!=='collect')throw Error('four or six cards did not complete trick');
    E.collect(s);
    save();render();
    return plays;
   })()`);
  const s=h.state();
  assert.ok(s&&s.lastTrick.length===played.length);
  assert.equal(s.trick.length,0);
  assert.equal(s.lastTrickWinner,s.lastTrickWinner|0);
  const panel=h.document.querySelector('[data-last-trick-panel]');
  assert.ok(panel,variant+' after collect');
  assert.match(panel.textContent,/آخر لمّة/);
  assert.match(panel.textContent,/أخذها/);
  const cards=[...panel.querySelectorAll('[data-last-trick-card]')];
  assert.deepEqual(cards.map(el=>el.getAttribute('data-last-trick-card')),Array.from(played,x=>x.id));
  assert.deepEqual(cards.map(el=>Number(el.getAttribute('data-last-trick-player'))),Array.from(played,x=>x.p));
  assert.ok(cards.every(el=>el.disabled),'read-only played cards');
  assert.ok(cards.every(el=>el.classList.contains('clean-deck-card')),'use approved real card faces');
  for(const x of played){
   assert.equal(s.hands[x.p].some(c=>c.id===x.id),false,'public played cards absent from current hand');
  }
  assert.deepEqual(h.errors,[]);
 });
}

test('last trick is NOT the current unfinished trick and never reveals private pending doubles',()=>{
 const h=start('trix-complex');
 h.eval(`(()=>{
  const s=active.state;
  s.phase='play';s.contract='complex';s.turn=0;
  s.closedDoubling=true;s.pendingDoubles={H13:2};s.doubles={};
  s.lastTrick=[];s.lastTrickWinner=null;
  s.trick=[{p:0,card:{id:'S2',s:'S',r:2}}];
  render();
 })()`);
 assert.equal(h.document.querySelector('[data-last-trick-panel]'),null);
 h.eval(`(()=>{
  const s=active.state;
  s.trick=[];
  s.lastTrick=[{p:0,card:{id:'S2',s:'S',r:2}},
   {p:1,card:{id:'S3',s:'S',r:3}},
   {p:2,card:{id:'S4',s:'S',r:4}},
   {p:3,card:{id:'S5',s:'S',r:5}}];
  s.lastTrickWinner=3;render();
 })()`);
 const panel=h.document.querySelector('[data-last-trick-panel]');
 assert.ok(panel);
 assert.equal(panel.querySelectorAll('[data-last-trick-card]').length,4);
 assert.equal(panel.querySelectorAll('[data-doubled-card],.trix-double-mark').length,0,'secret declarations not marked');
 assert.equal(panel.innerHTML.includes('H13'),false);
 assert.deepEqual(h.errors,[]);
});
test('new round resets the previous trick and winner instead of showing stale cards',()=>{
 for(const variant of ['tarneeb','400','trix-complex','bent','baloot','estimation']){
  const h=start(variant);
  h.eval(`(()=>{
   const s=active.state;
   s.lastTrick=[{p:0,card:{id:'H2',s:'H',r:2}},{p:1,card:{id:'H3',s:'H',r:3}},
    {p:2,card:{id:'H4',s:'H',r:4}},{p:3,card:{id:'H5',s:'H',r:5}}];
   s.lastTrickWinner=1;render();
  })()`);
  assert.ok(h.document.querySelector('[data-last-trick-panel]'));
  h.eval(`(()=>{
   const s=active.state;
   s.phase='roundEnd';
   if(s.kind==='trix'){s.remaining=['complex'];}
   ENGINES[s.kind].next(s);
   save();render();
  })()`);
  assert.equal(h.document.querySelector('[data-last-trick-panel]'),null,variant+' reset');
  assert.deepEqual(h.errors,[],variant);
 }
});
test('saved match includes exactly public previous cards and winner, not opponents private cards',()=>{
 const h=start('tarneeb');
 h.eval(`(()=>{
  const s=active.state;
  s.lastTrick=[{p:0,card:{id:'S2',s:'S',r:2}},{p:1,card:{id:'S3',s:'S',r:3}},
   {p:2,card:{id:'S4',s:'S',r:4}},{p:3,card:{id:'S5',s:'S',r:5}}];
  s.lastTrickWinner=1;save();render();
 })()`);
 const saved=h.state();
 assert.equal(saved.lastTrick.length,4);
 assert.equal(saved.lastTrickWinner,1);
 const panel=h.document.querySelector('[data-last-trick-panel]');
 assert.deepEqual([...panel.querySelectorAll('[data-last-trick-card]')].map(x=>x.getAttribute('data-last-trick-card')),['S2','S3','S4','S5']);
 assert.doesNotMatch(panel.outerHTML,/data-card-back-seat|data-private-card|pendingDoubles/);
 assert.deepEqual(h.errors,[]);
});
test('last-trick CSS keeps the complete mini cards upright and out of the active table',()=>{
 const css=fs.readFileSync('src/styles.css','utf8');
 const app=fs.readFileSync('src/app.js','utf8');
 const more=fs.readFileSync('src/views/expanded.js','utf8');
 assert.match(css,/Previous completed trick gallery/);
 assert.match(css,/\.last-trick-play>\.playing-card\s*\{[^}]*transform:none!important/);
 assert.match(css,/\.last-trick-cards\s*\{[^}]*direction:ltr/);
 assert.match(app,/function lastTrickPanel\(s\)/);
 assert.match(app,/\$\{lastTrickPanel\(s\)\}/);
 assert.match(more,/\$\{lastTrickPanel\(s\)\}/);
});
