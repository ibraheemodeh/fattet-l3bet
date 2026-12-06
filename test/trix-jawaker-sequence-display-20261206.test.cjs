'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Trix=require('../src/engines/trix.js');
const {harness}=require('./harness.cjs');
const app=fs.readFileSync('src/app.js','utf8');
const css=fs.readFileSync('src/styles.css','utf8');
const begin=app.indexOf('function trixSequenceBoard(s){');
const end=app.indexOf('\nfunction sequenceBoard(s)',begin);
assert.ok(begin>0&&end>begin,'independent Trix sequence renderer exists');
const C={
 suits:['S','H','D','C'],
 label:c=>({11:'J',12:'Q',13:'K',14:'A'}[c.r]||String(c.r)),
 symbol:{S:'♠',H:'♥',D:'♦',C:'♣'},
 suitName:{S:'بستوني',H:'كبة',D:'ديناري',C:'سنك'}
};
const renderBoard=vm.runInNewContext(app.slice(begin,end)+'\ntrixSequenceBoard;',{C});

test('Jawaker Trix sequences require J first, then exactly adjacent ranks to A or 2',()=>{
 const s=Trix.create({variant:'trix-complex',complex:true});
 s.phase='sequence';s.contract='sequence';s.turn=0;s.board={};
 s.hands[0]=[
  {s:'H',r:11,id:'H11'},{s:'H',r:10,id:'H10'},
  {s:'H',r:12,id:'H12'},{s:'H',r:13,id:'H13'},
  {s:'S',r:14,id:'S14'},{s:'D',r:2,id:'D2'}
 ];
 assert.deepEqual(Trix.legal(s,0),['H11']);
 Trix.play(s,0,'H11');
 assert.deepEqual(s.board.H,{lo:11,hi:11});
 s.turn=0;
 assert.deepEqual(Trix.legal(s,0),['H10','H12']);
 Trix.play(s,0,'H12');
 s.turn=0;
 assert.deepEqual(Trix.legal(s,0),['H10','H13']);
 assert.throws(()=>Trix.pass(s,0),/ورقة متاحة/);
});

test('Trix piles show four distinct suit columns with central J and adjoining targets',()=>{
 const html=renderBoard({phase:'sequence',board:{H:{lo:10,hi:12},S:{lo:11,hi:11}},kind:'trix'});
 assert.match(html,/class="trix-sequence-board"/);
 assert.equal((html.match(/class="trix-seq-lane(?: is-red)?"/g)||[]).length,4,'exactly four suit lanes');
 for(const suit of C.suits)assert.match(html,new RegExp('data-trix-seq-suit="'+suit+'"'));
 for(const rank of [10,11,12])assert.match(html,new RegExp('data-trix-seq-card="H'+rank+'"[^>]*data-trix-seq-state="played"'));
 for(const rank of [9,13])assert.match(html,new RegExp('data-trix-seq-card="H'+rank+'"[^>]*data-trix-seq-state="next"'));
 assert.doesNotMatch(html,/data-trix-seq-card="H14"/,'no fake K/A until the next rank is reached');
 assert.match(html,/data-trix-seq-card="D11"[^>]*data-trix-seq-state="next"/);
 assert.match(html,/data-trix-seq-card="C11"[^>]*data-trix-seq-state="next"/);
 assert.match(html,/data-trix-seq-total="4"/);
 assert.doesNotMatch(html,/pendingDoubles|data-opponent-hand|royal-face|classic-card-art/);
});

test('visible pile cards preserve exactly the public 52-card bounds without fake gaps',()=>{
 const html=renderBoard({kind:'trix',phase:'sequence',board:{
  S:{lo:2,hi:14},H:{lo:11,hi:11},D:{lo:10,hi:13}
 }});
 assert.equal((html.match(/data-trix-seq-state="played"/g)||[]).length,18);
 assert.match(html,/data-trix-seq-card="S14"[^>]*data-trix-seq-state="played"/);
 assert.match(html,/data-trix-seq-card="S2"[^>]*data-trix-seq-state="played"/);
 assert.doesNotMatch(html,/data-trix-seq-card="S15"/);
 assert.doesNotMatch(html,/data-trix-seq-card="S1"/);
 assert.match(html,/data-trix-seq-total="18"/);
});

test('the actual Trix Complex DOM uses responsive suit piles and legal hand highlights',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="trix-complex"]');
 h.eval("active.state.phase='sequence'; active.state.contract='sequence'; active.state.turn=0;"+
  "active.state.board={H:{lo:11,hi:11}};"+
  "active.state.hands[0]=[{id:'H10',s:'H',r:10},{id:'H12',s:'H',r:12},{id:'D11',s:'D',r:11},{id:'S2',s:'S',r:2}];render()");
 assert.ok(h.document.querySelector('.trix-sequence-board'));
 assert.equal(h.document.querySelectorAll('[data-trix-seq-suit]').length,4);
 assert.ok(h.document.querySelector('[data-trix-seq-card="H11"][data-trix-seq-state="played"]'));
 assert.ok(h.document.querySelector('[data-trix-seq-card="H10"][data-trix-seq-state="next"]'));
 assert.ok(h.document.querySelector('[data-trix-seq-card="H12"][data-trix-seq-state="next"]'));
 assert.equal(h.document.querySelectorAll('.trix-sequence-hand [data-trix-seq-playable]').length,3);
 assert.deepEqual(Array.from(h.document.querySelectorAll('.trix-sequence-hand [data-card]'),el=>el.dataset.card),['S2','H10','H12','D11'],'Trix hand groups suits and sorts each ascending like the reference');
 assert.ok(h.document.querySelector('.trix-sequence-hand [data-card="S2"][disabled]'));
 assert.ok(h.document.querySelector('[data-trix-suit-start]'));
 assert.equal(h.document.querySelector('.sequence-board'),null,'do not reuse tiny Sevens tiles for Game04');
 assert.deepEqual(h.errors,[]);
});

test('the selected clean cards, other games and private Trix doubles remain unaffected',()=>{
 assert.match(app,/function trixIsPublicDouble/);
 assert.match(app,/s\.closedDoubling&&s\.phase==='double'/);
 assert.match(app,/out=s\.kind==='trix'\?trixSequenceBoard\(s\):sequenceBoard\(s\)/);
 assert.match(app,/function sequenceBoard\(s\)/,'Sevens retains its own existing board');
 assert.match(app,/function hand\(s\)/);
 assert.match(app,/new Set\(legal\)/,'use O(1) hand legality for responsive UI');
 assert.match(app,/trixSequence\?a\.r-b\.r:b\.r-a\.r/,'Trix sequence chooses ascending per suit without altering other games');
 assert.match(css,/Game04 physical card-laying table/);
 assert.match(css,/\.felt-table\.wide-center/);
 assert.match(css,/\.trix-sequence-hand \.playing-card\[data-trix-seq-playable\]/);
 assert.match(css,/@media\(max-width:360px\)/);
 assert.match(css,/ONE APPROVED DECK — 2026-12-06/);
 assert.doesNotMatch(app,/function royalCardArt|function pipCardArt|classicDeckSrc/);
});


test('cards are genuine layered paper faces, not tiny numbered table cells',()=>{
 const s={kind:'trix',phase:'sequence',board:{H:{lo:9,hi:13},S:{lo:11,hi:11}}};
 const board=renderBoard(s);
 assert.match(board,/class="trix-seq-card-index"/);
 assert.match(board,/class="trix-seq-card-face"/);
 assert.match(board,/--trix-seq-shift:-?\d+(?:\.\d+)?px;--trix-seq-tilt:-?\d+(?:\.\d+)?deg/);
 assert.match(board,/data-trix-seq-card="H11"[^>]*data-trix-seq-state="played"/);
 assert.match(board,/data-trix-seq-card="H8"[^>]*data-trix-seq-state="next"/);
 assert.match(board,/data-trix-seq-card="H14"[^>]*data-trix-seq-state="next"/);
 assert.equal(board,renderBoard(s),'stable physical offsets across every rerender');
 assert.ok(board.includes('<i aria-hidden="true">♥</i>'),'mini suit shown beside court rank');
 assert.doesNotMatch(board,/<img\b|<canvas\b|pendingDoubles|s\.hands|data-private-card/);
 assert.match(css,/\.trix-seq-card\s*\{/);
 assert.match(css,/box-shadow:0 1px 0 #f6f6f2,0 2px 0 #adb8b4/);
 assert.match(css,/transform:translateX\(calc\(-50% \+ var\(--trix-seq-shift/);
 assert.match(css,/body\[data-page="game"\] \.trix-seq-card\.is-target/);
});

test('realistic vertical pile geometry holds full 13-card span on small phones',()=>{
 // Max offset 12 × 15px + 67px card height = 247px, less than
 // the 257px reserved for the 320-360px version of the stack.
 assert.match(css,/@media\(max-width:360px\)\{/);
 assert.match(css,/--trix-seq-step:15px/);
 assert.match(css,/height:257px/);
 assert.match(css,/height:67px/);
 assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
 assert.match(css,/\.felt-table\.wide-center\s*\{/);
 assert.match(css,/min-height:472px!important/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
 assert.doesNotMatch(css,/trix-seq-card[^\n]*animation:\s*.*infinite/);
});


test('physical Trix layout keeps vacant next slots behind played cards in both directions',()=>{
 const board=renderBoard({kind:'trix',phase:'sequence',board:{
  H:{lo:10,hi:12},S:{lo:11,hi:11}
 }});
 for(const [id,direction,state] of [['H9','down','next'],['H13','up','next'],
  ['H10','down','played'],['H11','start','played'],['H12','up','played']]){
  assert.match(board,new RegExp('data-trix-seq-card="'+id+'"[^>]*data-trix-seq-state="'+state+'"[^>]*data-trix-seq-direction="'+direction+'"'));
 }
 assert.equal((board.match(/class="trix-seq-next-mark"/g)||[]).length,6,
  'only adjacent legal vacancies get a + marker, not playable physical cards');
 assert.equal((board.match(/class="trix-seq-corner-rear"/g)||[]).length,4,
  'only played cards get a mirrored rank and suit');
 assert.match(css,/\.trix-seq-card\.is-played\s*\{\s*z-index:calc\(var\(--trix-seq-slot\) \+ 2\)/);
 assert.match(css,/\.trix-seq-card\.is-target\s*\{\s*z-index:0/);
 assert.match(css,/\.is-target\[data-trix-seq-direction="down"\] \.trix-seq-card-index/);
 assert.match(css,/\.trix-seq-next-mark/);
 assert.match(css,/\.trix-seq-corner-rear/);
});

test('Trix layout changes are visual only and full public sequence remains deterministic',()=>{
 const state={kind:'trix',phase:'sequence',board:{D:{lo:2,hi:14},S:{lo:11,hi:11}}};
 const a=renderBoard(state),b=renderBoard(state);
 assert.equal(a,b,'stable pile placement across rerenders and reloads');
 assert.match(a,/data-trix-seq-total="14"/);
 assert.equal((a.match(/data-trix-seq-state="played"/g)||[]).length,14);
 assert.doesNotMatch(a,/data-trix-seq-card="D15"|data-trix-seq-card="D1"/);
 assert.doesNotMatch(a,/pendingDoubles|s\.hands\[|private/);
 assert.match(css,/@media\(max-width:360px\)/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});
