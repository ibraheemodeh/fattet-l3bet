'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const Catalog=require('../src/catalog.js');
const {harness}=require('./harness.cjs');
const app=fs.readFileSync('src/app.js','utf8');
const more=fs.readFileSync('src/views/expanded.js','utf8');
const css=fs.readFileSync('src/styles.css','utf8');
const twoSolo=new Set(['solitaire','spider']);
const multiplayer=Catalog.filter(g=>g.category==='ورق'&&!twoSolo.has(g.id))
 .concat(Catalog.filter(g=>['jackaroo','jackaroo-complex'].includes(g.id)));
function enter(h,id){
 h.click('[data-page="library"]');
 h.click('[data-launch="'+id+'"]');
 assert.equal(h.eval('active.id'),id);
 return h.state();
}
function checkTable(h,s,id){
 const handList=Array.isArray(s.hands)?s.hands:s.kind==='tonj'?s.stocks:null;
 assert.ok(handList&&handList.length>=2,id+' needs real player hand or stock data');
 const badges=h.document.querySelectorAll('[data-card-hand-count-seat]');
 assert.equal(badges.length,handList.length,id+': counts must appear beside every player');
 for(let p=0;p<handList.length;p++){
  const expected=handList[p].length,el=h.document.querySelector('[data-card-hand-count-seat="'+p+'"]');
  assert.ok(el,id+': no player '+p+' counter');
  assert.equal(Number(el.getAttribute('data-card-hand-count')),expected,id+': wrong count for seat '+p);
  assert.match(el.textContent,new RegExp(''+expected));
  if(p===0)continue;
  const fan=h.document.querySelector('[data-card-back-seat="'+p+'"],[data-fan-seat="'+p+'"]');
  assert.ok(fan,id+': no private-face-down card display for seat '+p);
  const cards=fan.querySelectorAll('.card-back-mini,.mobile-fan-card');
  assert.equal(cards.length,Math.min(s.kind==='tonj'||h.document.querySelector('.expanded-game')?18:13,expected),id+': wrong back quantity seat '+p);
  assert.doesNotMatch(fan.outerHTML,/data-card="|data-rank=|data-suit=|data-double-owner=|data-doubled-card=/);
 }
}
test('every catalog multiplayer card game (including Jackaroo) renders counts and anonymous opponent card backs',()=>{
 const visited=[];
 for(const {id} of multiplayer){
  const h=harness();
  const s=enter(h,id);
  if(s.kind==='basra'){
   assert.equal(h.document.querySelectorAll('[data-card-hand-count-seat]').length,2);
   assert.ok(h.document.querySelector('.basra-opponent [data-card-back-seat="1"]'));
  }else checkTable(h,s,id);
  visited.push(id);
  assert.deepEqual(h.errors,[],id);
 }
 assert.ok(visited.length>=28,'entire catalog multiplayer card list must be exercised');
});

test('count and opponent fan update from current hand state, never an initial 13-card constant',()=>{
 for(const id of ['trix-complex','tarneeb','400','oldmaid','sevens','oono','hand','baloot','basra']){
  const h=harness();
  const s=enter(h,id);
  if(!Array.isArray(s.hands?.[1])||s.hands[1].length<2)continue;
  h.eval('active.state.hands[1].pop();render()');
  const afterCount=h.eval('active.state.hands[1].length');
  const badge=h.document.querySelector('[data-card-hand-count-seat="1"]');
  const fan=h.document.querySelector('[data-card-back-seat="1"],[data-fan-seat="1"]');
  assert.equal(+badge.getAttribute('data-card-hand-count'),afterCount,id);
  assert.equal(fan.querySelectorAll('.mobile-fan-card,.card-back-mini').length,
   Math.min(h.document.querySelector('.expanded-game')?18:13,afterCount),id);
  assert.deepEqual(h.errors,[],id);
 }
});

test('single-player solitaire and spider retain their genuine visible stock and face-down tableau, not fake opponents',()=>{
 for(const id of twoSolo){
  const h=harness();
  enter(h,id);
  assert.equal(h.document.querySelectorAll('[data-card-hand-count-seat],[data-card-back-seat]').length,0,id);
  assert.ok(h.document.querySelector('.card-back,.stock,.spider-scroll'),id+' must retain genuine stock/tableau backs');
  assert.deepEqual(h.errors,[],id);
 }
});

test('shared presentation is scoped to card tables, does not reveal opponent identities or private declarations',()=>{
 assert.match(app,/function publicHand\(s,p\)/);
 assert.match(app,/function cardBackFan\(s,p\)/);
 assert.match(app,/function trixSeatHandBadge\(s,p\)/);
 assert.match(app,/cardBackFan,trixSeatHandBadge/);
 // Other public seat information (double turn + public declared card) now
 // sits between the count chip and opaque backs; private back rendering stays.
 assert.ok(more.includes('${trixSeatHandBadge(s,p)}${penaltyDoubleTurn(s,p)}${penaltyDoubleSeat(s,p,card,esc,name)}${cardBackFan(s,p)}'),'public seat markers and opaque backs retain approved order');
 assert.match(css,/All card games — owner approved 2026-12-06/);
 assert.match(css,/\.expanded-game \.seat-chip:has\(>\.card-seat-hand-count\)/);
 assert.match(css,/\.mobile-premium-table \.mobile-opponent-fan\s*\{\s*display:block/);
 assert.doesNotMatch(app.slice(app.indexOf('function cardBackFan(s,p)'),app.indexOf('function player(s,p)')),
  /pendingDoubles|\.id|\.s\}|\.r\}|card\(\{/);
});

test('Tricks/closed Trix doubling privacy and owner-approved flat table remain unchanged',()=>{
 const h=harness();enter(h,'trix-complex');
 h.eval("active.state.phase='double';active.state.contract='complex';active.state.closedDoubling=true;"+
 "active.state.pendingDoubles={H13:2};active.state.doubles={};render()");
 assert.equal(h.document.querySelectorAll('[data-doubled-card]').length,0);
 assert.equal(h.document.querySelectorAll('[data-card-hand-count-seat]').length,4);
 h.eval("active.state.phase='play';active.state.doubles={H13:2};render()");
 assert.ok(h.document.querySelector('.felt-table>.player-2 [data-doubled-card="H13"]'));
 assert.equal(h.document.querySelectorAll('.trix-seq-next-mark,.trix-seq-empty').length,0);
 assert.deepEqual(h.errors,[]);
});
