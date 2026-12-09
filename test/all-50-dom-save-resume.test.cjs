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
function assertSameSavedMatch(actual,expected,message){
 // An active 20s turn ring legitimately freezes its remainingMs/startAt
 // when leaving the game and resumes at the same point on return.
 const a=structuredClone(actual),b=structuredClone(expected);
 const ac=a?.turnClock,bc=b?.turnClock;
 if(a)delete a.turnClock;
 if(b)delete b.turnClock;
 assert.deepEqual(a,b,message);
 if(ac||bc){
  assert.ok(ac&&bc,message+': missing active timer');
  assert.equal(ac.signature,bc.signature,message+': active seat/phase changed');
  assert.ok(ac.remainingMs<=bc.remainingMs+1000,message+': timer was reset');
 }
}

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
 assertSameSavedMatch(preResume.active,before.active,'fresh load mutated saved game');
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
 assertSameSavedMatch(after.active,before.active,'resume mutated saved state before a user action');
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

/*
 * Previous configurable-mode checks only verified fresh games. These cases
 * deliberately advance the *selected variant* before saving, then advance
 * it again in a second DOM context and check a third cold reload.
 * This is offline persistence QA, NOT official Jawaker parity.
 */
function advanceVariantThroughTable(h,id){
 if(id==='solitaire'){h.click('[data-action="sol-draw"]');return;}
 if(id==='spider'){h.click('[data-action="spider-draw"]');return;}
 if(id==='mines'){
  const state=h.state(),board=state.variant==='jawaker-duel-local'?state.boards[0]:state;
  const i=board.cells.findIndex(c=>!c.open&&!c.flag&&!c.mine);
  assert.ok(i>=0,'No safe unopened mine cell for DOM interaction');
  h.click('[data-mine="'+i+'"]');
  return;
 }
 h.eval("(function(){const s=active.state;if(s.phase==='roundEnd')ENGINES[s.kind].next(s);else ENGINES[s.kind].bot(s);after();})()");
 assert.deepEqual(h.errors,[],'The chosen variant bot action crashed '+id);
}

for(const [id,options] of modes){
 test('HTML alternative-mode MID-MATCH progression: '+id+' '+JSON.stringify(options),
  {timeout:40000},()=>{
   const storage=new Map(),first=harness(storage);
   first.eval('createGame('+JSON.stringify(id)+','+JSON.stringify(options)+')');
   const opening=snapshot(storage).active;
   assert.equal(opening.id,id);
   advanceVariantThroughTable(first,id);
   assert.deepEqual(first.errors,[],'first action failed '+id);
   const progressed=snapshot(storage).active;
   assert.notDeepEqual(progressed.state,opening.state,
    'initial action failed to persist a change for variant '+id);
   assert.equal(progressed.state.phase!=='over',true,
    'variant finished unexpectedly after its first move '+id);
   const loaded=harness(storage);
   assert.deepEqual(loaded.errors,[],'fresh DOM crashed '+id);
   assert.ok(loaded.document.querySelector('[data-action="resume"]'),
    'mid-match variant cannot be resumed '+id);
   loaded.click('[data-action="resume"]');
   assert.deepEqual(loaded.state(),progressed.state,'reload changed variant state '+id);
   assertSameSavedMatch(snapshot(storage).active,progressed,
    'opening variant changed its persisted JSON just by being resumed '+id);
   assert.equal(loaded.document.body.dataset.activeGame,id);
   assert.ok(loaded.document.querySelector('.game-toolbar'),'no resumed game toolbar '+id);
   advanceVariantThroughTable(loaded,id);
   assert.deepEqual(loaded.errors,[],'post-resume action failed '+id);
   const again=snapshot(storage).active;
   assert.notDeepEqual(again.state,progressed.state,
    'post-resume variant action was not saved '+id);
   const third=harness(storage);
   assert.ok(third.document.querySelector('[data-action="resume"]'),
    'second variant progression is no longer resumable '+id);
   third.click('[data-action="resume"]');
   assert.deepEqual(third.state(),again.state,
    'second cold reload failed to preserve variant progress '+id);
   assert.deepEqual(third.errors,[],'second reload crashed '+id);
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

test('corrupt records do not crash the main screen or delete valid match history',()=>{
 const storage=new Map(),seed=harness(storage);
 seed.eval("createGame('tarneeb')");
 const saved=snapshot(storage),ok={
  id:'tarneeb',key:'completed-game-1',at:'2026-12-02T05:00:00.000Z',
  won:true,draw:false,summary:'31 / 12'
 };
 saved.records=[null,12,'bad',[],{id:null,won:false},ok];
 storage.set(KEY,JSON.stringify(saved));
 const fixed=harness(storage);
 assert.deepEqual(fixed.errors,[],'invalid historic results must not break home screen');
 assert.ok(fixed.document.querySelector('[data-action="resume"]'),
  'valid saved game must survive record recovery');
 assert.equal(fixed.eval('data.records.length'),1,'reject only malformed entries');
 assert.equal(fixed.eval('data.records[0].key'),'completed-game-1');
 fixed.click('[data-page="records"]');
 assert.equal(fixed.document.querySelectorAll('.record').length,1);
 fixed.click('[data-page="home"]');
 fixed.click('[data-action="resume"]');
 assert.equal(fixed.document.body.dataset.activeGame,'tarneeb');
 assert.deepEqual(fixed.state(),saved.active.state);
});

for(const g of catalog.filter(g=>!['chess','mines','solitaire','spider'].includes(g.engine))){
 test('mid-match HTML reload after legal engine actions: '+String(g.index).padStart(2,'0')+' '+g.id,
  {timeout:30000},()=>{
   const storage=new Map(),first=harness(storage);
   first.eval('createGame('+JSON.stringify(g.id)+')');
   const initial=JSON.stringify(first.state());
   for(let n=0;n<3;n++){
    if(first.state().phase==='over')break;
    first.eval("(function(){const s=active.state; if(s.phase==='roundEnd') ENGINES[s.kind].next(s); else ENGINES[s.kind].bot(s); after();})()");
    assert.deepEqual(first.errors,[],'DOM error after move '+n+' '+g.id);
    assert.ok(!first.document.querySelector('.empty-state h2')?.textContent.includes('تعذر'),
     'table rendered recovery error after move '+n+' '+g.id);
   }
   const expected=first.state();
   assert.notEqual(JSON.stringify(expected),initial,'no move was persisted '+g.id);
   const before=snapshot(storage).active;
   assert.equal(before.id,g.id,'wrong stored game after moves');
   const second=harness(storage);
   assert.deepEqual(second.errors,[],'reopened app crashed '+g.id);
   assert.ok(second.document.querySelector('[data-action="resume"]'),
    'no resume action after moves '+g.id);
   second.click('[data-action="resume"]');
   assert.deepEqual(second.state(),expected,
    'mid-match state changed while reloading '+g.id);
   assertSameSavedMatch(snapshot(storage).active,before,'resume modified persisted progress');
   assert.ok(second.document.querySelector('.game-toolbar'),
    'resumed mid-match table missing '+g.id);
  });
}

test('mid-match HTML reload for the four non-bot game engines', {timeout:90000},()=>{
 function reopen(id, options, firstAction, secondAction){
  const storage=new Map(),first=harness(storage);
  first.eval('createGame('+JSON.stringify(id)+','+JSON.stringify(options||{})+')');
  const start=JSON.stringify(first.state());
  firstAction(first);
  assert.deepEqual(first.errors,[],'first action crashed '+id);
  const progressed=first.state();
  assert.notEqual(JSON.stringify(progressed),start,'first action made no persistent change '+id);
  assert.equal(progressed.phase,'play','first action ended '+id+' unexpectedly');
  const saved=snapshot(storage).active;
  assert.equal(saved.id,id);
  const second=harness(storage);
  assert.deepEqual(second.errors,[],'reload failed '+id);
  assert.ok(second.document.querySelector('[data-action="resume"]'),'resume missing '+id);
  second.click('[data-action="resume"]');
  assert.deepEqual(second.state(),progressed,'restored midgame state differs '+id);
  assertSameSavedMatch(snapshot(storage).active,saved,'reopening changed saved JSON '+id);
  assert.ok(second.document.querySelector('.game-toolbar'),'table toolbar missing '+id);
  secondAction(second);
  assert.deepEqual(second.errors,[],'next action after resume crashed '+id);
  assert.notEqual(JSON.stringify(second.state()),JSON.stringify(progressed),
   'next action after resume had no persistent effect '+id);
  const third=harness(storage);
  assert.ok(third.document.querySelector('[data-action="resume"]'),
   'second progression was not saved '+id);
  third.click('[data-action="resume"]');
  assert.deepEqual(third.state(),second.state(),'second reload lost progressed state '+id);
 }
 reopen('chess',{},h=>{
  h.click('[data-square="e2"]');
  h.click('[data-square="e4"]');
  assert.equal(h.state().moves.length,1);
 },h=>{
  assert.equal(h.state().turn,1);
  assert.ok(h.tick(),'Black computer move should be scheduled after restoring chess');
  assert.equal(h.state().moves.length,2);
 });
 reopen('solitaire',{},h=>{
  h.click('[data-action="sol-draw"]');
  assert.equal(h.state().waste.length,3);
 },h=>{
  h.click('[data-action="sol-draw"]');
  assert.equal(h.state().waste.length,6);
 });
 reopen('spider',{},h=>{
  h.click('[data-action="spider-draw"]');
  assert.equal(h.state().stock.length,40);
 },h=>{
  h.click('[data-action="spider-draw"]');
  assert.equal(h.state().stock.length,30);
 });
 reopen('mines',{variant:'jawaker-timed-practice'},h=>{
  h.click('[data-mine="0"]');
  assert.equal(h.state().started,true);
  assert.equal(h.state().cells[0].mine,false);
 },h=>{
  const i=h.state().cells.findIndex(c=>!c.open);
  assert.ok(i>=0,'should have a closed cell for subsequent flag move');
  h.click('[data-action="flag-mode"]');
  h.click('[data-mine="'+i+'"]');
  assert.equal(h.state().cells[i].flag,true);
 });
});

test('missing or invalid saved profile and record sections cannot erase a valid match',()=>{
 const variants=[
  {label:'records missing',change:s=>{delete s.records;}},
  {label:'records null',change:s=>{s.records=null;}},
  {label:'records string',change:s=>{s.records='not-an-array';}},
  {label:'records object',change:s=>{s.records={id:'fake'};}},
  {label:'profile missing',change:s=>{delete s.profile;},oneRecord:true},
  {label:'profile null',change:s=>{s.profile=null;},oneRecord:true},
  {label:'profile array',change:s=>{s.profile=['bad'];},oneRecord:true},
  {label:'profile number',change:s=>{s.profile=42;},oneRecord:true}
 ];
 for(const v of variants){
  const storage=new Map(),first=harness(storage);
  first.eval("createGame('tarneeb')");
  const saved=snapshot(storage);
  if(v.oneRecord)saved.records=[{
   id:'tarneeb',key:'completed-game-1',at:'2026-12-02T05:00:00.000Z',
   won:true,draw:false,summary:'31 / 12'
  }];
  const expectedState=JSON.parse(JSON.stringify(saved.active.state));
  v.change(saved);
  storage.set(KEY,JSON.stringify(saved));
  const next=harness(storage);
  assert.deepEqual(next.errors,[],v.label+' crashed during startup');
  assert.ok(next.document.querySelector('[data-action="resume"]'),
   v.label+' silently discarded the saved match');
  assert.equal(next.eval('data.profile.name'),'إبراهيم',
   v.label+' should retain or safely recover display name');
  assert.equal(next.eval('data.records.length'),v.oneRecord?1:0,
   v.label+' unexpectedly discarded valid records or retained malformed data');
  next.click('[data-action="resume"]');
  assert.deepEqual(next.errors,[],v.label+' crashed during resume');
  assert.equal(next.document.body.dataset.activeGame,'tarneeb');
  assert.deepEqual(next.state(),expectedState,
   v.label+' changed valid progress after restoring');
  next.eval('save()');
  const repaired=snapshot(storage);
  assert.ok(Array.isArray(repaired.records),v.label+' did not repair record type');
  assert.equal(repaired.profile.name,'إبراهيم',v.label+' did not repair profile');
 }
});

test('corrupt profile settings never stall a restored bot or invalidate the game',()=>{
 const invalidSettings=[
  {speed:999999999,theme:'unrecognized-theme',cardStyle:[],handOrder:{},sound:'false',largeCards:'true'},
  {speed:-1,theme:3,cardStyle:'',handOrder:'random',sound:null,largeCards:null},
  {speed:'Infinity',theme:null,cardStyle:null,handOrder:null,sound:1,largeCards:1},
  {speed:'slow',theme:['royal'],cardStyle:'custom',handOrder:3,sound:[],largeCards:[]},
  {speed:0,theme:{},cardStyle:{},handOrder:[],sound:{},largeCards:{}}
 ];
 for(const invalid of invalidSettings){
  const storage=new Map(),seed=harness(storage);
  seed.eval("createGame('tarneeb')");
  const original=snapshot(storage);
  original.profile={...original.profile,...invalid};
  const exact=JSON.parse(JSON.stringify(original.active.state));
  storage.set(KEY,JSON.stringify(original));
  const recovered=harness(storage);
  assert.deepEqual(recovered.errors,[],'startup with damaged settings failed');
  assert.equal(recovered.eval('data.profile.speed'),850,'invalid AI delay must reset');
  assert.equal(recovered.eval('data.profile.theme'),'emerald');
  assert.equal(recovered.eval('data.profile.cardStyle'),'clean','corrupt saved style must migrate to the sole approved design');
  assert.equal(recovered.eval('data.profile.handOrder'),'suit');
  assert.equal(recovered.eval('data.profile.sound'),true);
  assert.equal(recovered.eval('data.profile.largeCards'),false);
  assert.ok(recovered.document.querySelector('[data-action="resume"]'));
  recovered.click('[data-action="resume"]');
  assert.deepEqual(recovered.state(),exact,'repaired profile must not reset cards or scores');
  recovered.eval('save()');
  const stored=snapshot(storage);
  assert.equal(stored.profile.speed,850);
  assert.equal(stored.profile.theme,'emerald');
  assert.deepEqual(stored.active.state,exact);
 }
 const storage=new Map(),seed=harness(storage);
 seed.eval("createGame('tarneeb')");
 const saved=snapshot(storage);
 saved.profile={...saved.profile,speed:'1400',theme:'royal',cardStyle:'luxury',
  handOrder:'rank',sound:false,largeCards:true};
 storage.set(KEY,JSON.stringify(saved));
 const valid=harness(storage);
 assert.deepEqual(valid.errors,[]);
 assert.equal(valid.eval('data.profile.speed'),1400,'old numeric-string speed should upgrade cleanly');
 assert.equal(valid.eval('data.profile.theme'),'royal');
 assert.equal(valid.eval('data.profile.cardStyle'),'clean','legacy luxury style must migrate to the sole approved design');
 assert.equal(valid.eval('data.profile.handOrder'),'rank');
 assert.equal(valid.eval('data.profile.sound'),false);
 assert.equal(valid.eval('data.profile.largeCards'),true);
 valid.click('[data-action="resume"]');
 assert.deepEqual(valid.state(),saved.active.state);
});
