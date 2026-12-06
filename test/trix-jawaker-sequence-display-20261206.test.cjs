'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const Trix=require('../src/engines/trix.js');
const {harness}=require('./harness.cjs');
const app=fs.readFileSync('src/app.js','utf8');
const css=fs.readFileSync('src/styles.css','utf8');
const start=app.indexOf('function trixSequenceBoard(s){'),end=app.indexOf('\nfunction sequenceBoard(s)',start);
assert.ok(start>0&&end>start,'Trix renderer must remain independent from Sevens');
const C={suits:['S','H','D','C'],
 label:c=>({11:'J',12:'Q',13:'K',14:'A'}[c.r]||String(c.r)),
 symbol:{S:'♠',H:'♥',D:'♦',C:'♣'},
 suitName:{S:'بستوني',H:'كبة',D:'ديناري',C:'سنك'}};
const render=vm.runInNewContext(app.slice(start,end)+'\ntrixSequenceBoard;',{C});

test('Trix sequence rules still require J to open and legal adjacent ranks only',()=>{
 const s=Trix.create({variant:'trix-complex',complex:true});
 s.phase='sequence';s.contract='sequence';s.turn=0;s.board={};
 s.hands[0]=[{s:'H',r:11,id:'H11'},{s:'H',r:10,id:'H10'},
 {s:'H',r:12,id:'H12'},{s:'H',r:13,id:'H13'},
 {s:'S',r:14,id:'S14'},{s:'D',r:2,id:'D2'}];
 assert.deepEqual(Trix.legal(s,0),['H11']);
 Trix.play(s,0,'H11');s.turn=0;
 assert.deepEqual(Trix.legal(s,0),['H10','H12']);
 Trix.play(s,0,'H12');s.turn=0;
 assert.deepEqual(Trix.legal(s,0),['H10','H13']);
 assert.throws(()=>Trix.pass(s,0),/ورقة متاحة/);
});

test('actual tabletop has NO instruction text, suit counters or overhead panels',()=>{
 const board=render({kind:'trix',phase:'sequence',board:{S:{lo:11,hi:12},H:{lo:10,hi:11}}});
 assert.equal((board.match(/data-trix-seq-suit="/g)||[]).length,4);
 assert.doesNotMatch(board,/trix-sequence-heading|trix-seq-lane-head|<h[1-6]\b|<p\b|<small\b/);
 assert.doesNotMatch(board,/trix-seq-next-mark|trix-seq-card\.is-target|data-trix-seq-state="next"/);
 assert.match(board,/class="trix-seq-lanes"/);
 assert.match(board,/data-trix-seq-total="4"/);
 assert.equal((board.match(/data-trix-seq-state="played"/g)||[]).length,4);
});

test('only played cards render; empty suits have no artificial J markers',()=>{
 const board=render({kind:'trix',phase:'sequence',board:{H:{lo:10,hi:12},S:{lo:11,hi:11}}});
 for(const rank of [10,11,12])assert.match(board,new RegExp('data-trix-seq-card="H'+rank+'"[^>]*data-trix-seq-state="played"'));
 assert.doesNotMatch(board,/data-trix-seq-card="H9"|data-trix-seq-card="H13"/);
 assert.equal((board.match(/class="trix-seq-empty/g)||[]).length,0,'unstarted suits must stay blank');
 assert.equal((board.match(/class="trix-seq-corner-rear"/g)||[]).length,4);
 assert.equal((board.match(/class="trix-seq-card-face"/g)||[]).length,4);
 assert.doesNotMatch(board,/trix-seq-empty|trix-seq-next-mark|is-target/);
 assert.doesNotMatch(board,/pendingDoubles|s\.hands|data-private-card|<img\b/);
});

test('new empty table has no guide symbols or ghost cards',()=>{
 const board=render({kind:'trix',phase:'sequence',board:{}});
 assert.equal((board.match(/class="trix-seq-empty/g)||[]).length,0);
 assert.equal((board.match(/data-trix-seq-card=/g)||[]).length,0);
 assert.match(board,/data-trix-seq-total="0"/);
 assert.doesNotMatch(board,/trix-seq-next-mark|is-target|lane-head|sequence-heading/);
});

test('complete sequences render all 52 real cards once, with no extras',()=>{
 const board=render({kind:'trix',phase:'sequence',board:Object.fromEntries(C.suits.map(s=>[s,{lo:2,hi:14}]))});
 assert.equal((board.match(/data-trix-seq-card=/g)||[]).length,52);
 assert.equal((board.match(/data-trix-seq-state="played"/g)||[]).length,52);
 assert.equal((board.match(/class="trix-seq-empty/g)||[]).length,0);
 assert.match(board,/data-trix-seq-total="52"/);
 assert.doesNotMatch(board,/data-trix-seq-card="[SHDC](?:1|15)"/);
});

test('paper overlap is deterministic and has readable corner ranks on every pile',()=>{
 const state={kind:'trix',phase:'sequence',board:{H:{lo:8,hi:13},D:{lo:10,hi:11}}};
 const a=render(state);
 assert.equal(a,render(state));
 assert.match(a,/--trix-seq-slot:\d+;--trix-seq-shift:-?\d+(?:\.\d+)?px;--trix-seq-tilt:-?\d+(?:\.\d+)?deg/);
 assert.match(a,/class="trix-seq-card-index"/);
 assert.match(a,/class="trix-seq-card-face"/);
 assert.match(a,/class="trix-seq-corner-rear"/);
 assert.match(css,/transform:translateX\(calc\(-50% \+ var\(--trix-seq-shift/);
 assert.match(css,/z-index:calc\(var\(--trix-seq-slot\) \+ 2\)/);
 assert.match(css,/background:#fff;/);
 assert.doesNotMatch(a,/data-trix-seq-state="next"/);
});

test('live Game04 screen draws ordinary piles and legal hand cards correctly',()=>{
 const h=harness();h.click('[data-page="library"]');h.click('[data-launch="trix-complex"]');
 h.eval("active.state.phase='sequence';active.state.contract='sequence';active.state.turn=0;"+
  "active.state.board={H:{lo:11,hi:11}};"+
  "active.state.hands[0]=[{id:'H10',s:'H',r:10},{id:'H12',s:'H',r:12},{id:'D11',s:'D',r:11},{id:'S2',s:'S',r:2}];render()");
 assert.ok(h.document.querySelector('.trix-sequence-board'));
 assert.equal(h.document.querySelectorAll('[data-trix-seq-suit]').length,4);
 assert.ok(h.document.querySelector('[data-trix-seq-card="H11"].is-played'));
 assert.equal(h.document.querySelectorAll('.trix-seq-empty').length,0);
 assert.equal(h.document.querySelectorAll('.trix-seq-card.is-target').length,0);
 assert.equal(h.document.querySelectorAll('.trix-sequence-hand [data-trix-seq-playable]').length,3);
 assert.deepEqual(Array.from(h.document.querySelectorAll('.trix-sequence-hand [data-card]'),el=>el.dataset.card),['S2','H10','H12','D11']);
 assert.ok(h.document.querySelector('.trix-sequence-hand [data-card="S2"][disabled]'));
 assert.equal(h.document.querySelector('.sequence-board'),null,'Sevens tiny tiles not used for Trix');
 assert.deepEqual(h.errors,[]);
});

test('compact mobile layout fits 13 layered cards without animated overhead',()=>{
 assert.match(css,/Game04 physical card-laying table/);
 assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
 assert.match(css,/@media\(max-width:650px\)/);
 assert.match(css,/@media\(max-width:360px\)/);
 assert.match(css,/--trix-seq-step:14px/);
 assert.match(css,/height:236px/);
 // Scope shadowless tabletop checks to the sequence surface only.
 // Subsequent owner-requested glowing doubled cards intentionally have shadows.
 const flatStart=css.lastIndexOf('/* Game04 physical card-laying table');
 const flatEnd=css.indexOf('/* Game04 complete table visibility',flatStart);
 assert.ok(flatStart>=0 && flatEnd>flatStart,'find the distinct Trix sequence CSS surface');
 assert.doesNotMatch(css.slice(flatStart,flatEnd),/box-shadow:(?!none)|text-shadow:|trix-seq-empty|trix-seq-stack::before/);
 assert.match(css,/width:min\(100%,47px\);height:64px/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
 assert.doesNotMatch(css,/\.trix-seq-next-mark|\.trix-seq-lane-head|\.trix-sequence-heading/);
});

test('approved clean deck, Trix doubles and unrelated Sevens board are preserved',()=>{
 assert.match(app,/function trixIsPublicDouble/);
 assert.match(app,/s\.closedDoubling&&s\.phase==='double'/);
 assert.match(app,/out=s\.kind==='trix'\?trixSequenceBoard\(s\):sequenceBoard\(s\)/);
 assert.match(app,/function sequenceBoard\(s\)/);
 assert.match(app,/new Set\(legal\)/);
 assert.match(app,/trixSequence\?a\.r-b\.r:b\.r-a\.r/);
 assert.match(css,/ONE APPROVED DECK — 2026-12-06/);
 assert.doesNotMatch(app,/function royalCardArt|function pipCardArt|classicDeckSrc/);
});


test('having a J with no other playable card forces J instead of pass',()=>{
 const s=Trix.create({variant:'trix-complex',complex:true});
 s.phase='sequence';s.contract='sequence';s.turn=0;
 s.board={S:{lo:10,hi:12}};
 s.hands[0]=[
  {id:'H11',s:'H',r:11}, // unstarted suit: playable J
  {id:'S5',s:'S',r:5},   // non-adjacent
  {id:'D9',s:'D',r:9}    // D not opened
 ];
 assert.deepEqual(Trix.legal(s,0),['H11']);
 assert.throws(()=>Trix.pass(s,0),/لديك ورقة متاحة/);
 assert.throws(()=>Trix.play(s,0,'S5'),/ورقة غير متاحة/);
 Trix.play(s,0,'H11');
 assert.deepEqual(s.board.H,{lo:11,hi:11});
 assert.equal(s.hands[0].some(c=>c.id==='H11'),false);
});

test('J may be held while playing another legal card but pass is always forbidden',()=>{
 const s=Trix.create({variant:'trix-complex',complex:true});
 s.phase='sequence';s.contract='sequence';s.turn=0;
 s.board={S:{lo:11,hi:11}};
 s.hands[0]=[
  {id:'C11',s:'C',r:11},
  {id:'S10',s:'S',r:10},
  {id:'D3',s:'D',r:3}
 ];
 assert.deepEqual(Trix.legal(s,0),['C11','S10']);
 assert.throws(()=>Trix.pass(s,0),/لديك ورقة متاحة/);
 Trix.play(s,0,'S10');
 assert.ok(s.hands[0].some(c=>c.id==='C11'),'may keep J when another move exists');
});

test('computer must throw its only playable J, never pass',()=>{
 const s=Trix.create({variant:'trix-complex',complex:true});
 s.phase='sequence';s.contract='sequence';s.turn=1;
 s.board={S:{lo:11,hi:11}};
 s.hands[1]=[{id:'D11',s:'D',r:11},{id:'H8',s:'H',r:8}];
 assert.deepEqual(Trix.legal(s,1),['D11']);
 Trix.bot(s);
 assert.deepEqual(s.board.D,{lo:11,hi:11});
 assert.equal(s.hands[1].some(c=>c.id==='D11'),false);
});
