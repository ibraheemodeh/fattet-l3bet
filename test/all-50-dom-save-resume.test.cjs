'use strict';
/*
 * Real DOM/localStorage regression: every catalog game must survive a fresh
 * page context and resume into a playable, error-free table.
 * Not a multiplayer or Jawaker-full-parity certification.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const catalog=require('../src/catalog');
const {harness}=require('./harness.cjs');
const KEY='fattet-l3bet-v1';

function snapshot(storage){
 const text=storage.get(KEY);
 assert.ok(typeof text==='string'&&text.length>0,'missing persisted game JSON');
 return JSON.parse(text);
}
function verifyResume(id,options={}){
 const storage=new Map(),first=harness(storage);
 first.eval('createGame('+JSON.stringify(id)+','+JSON.stringify(options)+')');
 assert.deepEqual(first.errors,[],'new table generated an uncaught console error');
 assert.equal(first.document.body.dataset.page,'game','new session is not on a table');
 assert.ok(first.document.querySelector('.game-toolbar'),'new session lacks controls');
 assert.ok(!first.document.querySelector('.empty-state h2')?.textContent.includes('تعذر'),
  'new session fell into recovery error');
 const before=snapshot(storage);
 assert.equal(before.active?.id,id,'wrong persisted game');
 assert.ok(before.active.state&&typeof before.active.state.phase==='string');
 assert.equal(before.active.state.phase!=='over',true,'new game should be resumable');
 const second=harness(storage);
 assert.deepEqual(second.errors,[],'reloaded shell has console errors');
 assert.equal(second.document.body.dataset.page,'home','reloaded page must start on home');
 assert.ok(second.document.querySelector('[data-action="resume"]'),
  'missing resume affordance for '+id);
 const preResume=snapshot(storage);
 assert.deepEqual(preResume.active,before.active,'fresh load mutated saved game');
 second.click('[data-action="resume"]');
 assert.deepEqual(second.errors,[],'resume produced a runtime error');
 assert.equal(second.document.body.dataset.page,'game','resume did not open game');
 assert.equal(second.document.body.dataset.activeGame,id,'resume opened wrong catalog game');
 assert.ok(second.document.querySelector('.game-toolbar'),'resumed game has no toolbar');
 assert.ok(second.document.querySelector('.play-surface'),'resumed game has no playing surface');
 assert.ok(!second.document.querySelector('.empty-state h2')?.textContent.includes('تعذر'),
  'resume silently rendered recovery error');
 const after=snapshot(storage);
 assert.equal(after.active.id,id);
 // Chess clock is live and allowed to advance in RAM after resume.
 // Persisted state and selected variant must remain untouched at this checkpoint.
 assert.deepEqual(after.active,before.active,'resume mutated saved state before a user action');
 return before.active.state;
}

test('50-game DOM persistence inventory keeps every distinct playable catalog entry',()=>{
 assert.equal(catalog.length,50);
 assert.equal(new Set(catalog.map(g=>g.id)).size,50);
});
for(const g of catalog){
 test('HTML save/reload/resume: '+String(g.index).padStart(2,'0')+' '+g.id,
  {timeout:20000},()=>{
   const state=verifyResume(g.id);
   assert.equal(state.kind,g.engine,'engine kind changed in stored JSON');
  });
}

const modes=[
 ['tarneeb',{target:41}],
 ['tarneeb',{target:61}],
 ['egyptian',{target:41}],
 ['hand',{players:2}],
 ['hand',{players:5}],
 ['banakil',{players:2}],
 ['concan',{players:5,openingThreshold:71}],
 ['concan',{players:4,openingThreshold:51,partner:true}],
 ['oono',{players:2}],
 ['oono-plus',{players:3}],
 ['ludo',{players:3,quick:true}],
 ['batak',{roundLimit:10}],
 ['snakes',{variant:'jawaker-practice',players:2,randomStarter:true}],
 ['solitaire',{variant:'jawaker-timed-practice'}],
 ['solitaire',{variant:'jawaker-duel-local'}],
 ['spider',{variant:'jawaker-timed-practice'}],
 ['mines',{variant:'jawaker-timed-practice'}],
 ['mines',{variant:'jawaker-duel-local'}]
];
for(const [id,options] of modes){
 test('HTML alternative-mode persistence: '+id+' '+JSON.stringify(options),
  {timeout:20000},()=>{
   const state=verifyResume(id,options);
   if(options.target!==undefined)assert.equal(state.target,options.target);
   if(options.roundLimit!==undefined)assert.equal(state.roundLimit,options.roundLimit);
   if(options.players!==undefined){
    const seats=id==='ludo'?state.players:(state.hands?.length??state.positions?.length);
    assert.equal(seats,options.players,'selected seat count not persisted');
    if(id==='ludo'){
     assert.equal(state.positions.length,4,'Ludo keeps fixed four-slot board');
     assert.ok(state.positions[3].every(pos=>pos===-1),
      'inactive fourth seat must not receive a quick-start piece');
    }
   }
   if(options.variant?.startsWith('jawaker-'))assert.equal(state.variant,options.variant);
   if(id==='concan')assert.equal(state.threshold,options.openingThreshold);
  });
}

test('corrupt profile name does not prevent restoration of a valid saved game',()=>{
 const invalidNames=[null,123,{},[],'' ,' '.repeat(8)];
 for(const invalid of invalidNames){
  const storage=new Map();
  const first=harness(storage);
  first.eval("createGame('tarneeb')");
  const saved=snapshot(storage);
  saved.profile.name=invalid;
  storage.set(KEY,JSON.stringify(saved));
  const recovered=harness(storage);
  assert.deepEqual(recovered.errors,[],
   'startup must survive invalid saved name '+JSON.stringify(invalid));
  assert.equal(recovered.eval('data.profile.name'),'إبراهيم');
  assert.ok(recovered.document.querySelector('[data-action="resume"]'));
  recovered.click('[data-action="resume"]');
  assert.equal(recovered.document.body.dataset.activeGame,'tarneeb');
  assert.ok(recovered.document.querySelector('.game-toolbar'));
  assert.deepEqual(recovered.state(),saved.active.state,
   'profile repair must not discard valid game progress');
 }
 const storage=new Map(),saved={
  version:1,records:[],favorites:[],active:null,
  profile:{name:'م'.repeat(150),speed:850,sound:false,theme:'emerald'}
 };
 storage.set(KEY,JSON.stringify(saved));
 const loaded=harness(storage);
 assert.equal(loaded.eval('data.profile.name').length,24,
  'imported names cannot bypass the 24-character display limit');
 assert.deepEqual(loaded.errors,[]);
});
