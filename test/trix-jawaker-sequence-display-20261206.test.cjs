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
 assert.match(css,/GAME04: J-anchored Trix piles/);
 assert.match(css,/\.felt-table\.wide-center/);
 assert.match(css,/\.trix-sequence-hand \.playing-card\[data-trix-seq-playable\]/);
 assert.match(css,/@media\(max-width:360px\)/);
 assert.match(css,/ONE APPROVED DECK — 2026-12-06/);
 assert.doesNotMatch(app,/function royalCardArt|function pipCardArt|classicDeckSrc/);
});
