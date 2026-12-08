'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');
const KEY='fattet-l3bet-v1';
function withoutLiveTurnClock(value){const v=typeof value==='string'?JSON.parse(value):structuredClone(value);if(v.active)delete v.active.turnClock;return v;}

function seededMatch(){
 const storage=new Map(),h=harness(storage);
 h.eval("createGame('tarneeb')");
 h.eval("data.favorites=['tarneeb','chess'];data.records=[{id:'tarneeb',key:'historic',won:true,draw:false,at:'2026-12-02T05:00:00Z',summary:'31 / 12'}];save()");
 return {h,storage,expected:JSON.parse(storage.get(KEY))};
}
function fauxFile(text,size=text.length){
 return '{size:'+size+',text:()=>Promise.resolve('+JSON.stringify(text)+')}';
}
async function chooseImport(h,text,size=text.length){
 return h.eval('readBackup('+fauxFile(text,size)+')');
}
test('M1 backup: settings expose offline export/import without external service',()=>{
 const {h}=seededMatch();
 h.click('[data-page="settings"]');
 assert.ok(h.document.querySelector('[data-action="backup-export"]'));
 assert.ok(h.document.querySelector('#backup-input[type="file"]'));
 assert.match(h.document.querySelector('.backup-panel').textContent,/دون حساب أو إنترنت/);
 assert.deepEqual(h.errors,[]);
});
test('M1 backup: export serializes current active game, favorite IDs, settings and history',()=>{
 const {h,expected}=seededMatch();
 h.eval("globalThis.Blob=class{constructor(parts,opts){globalThis.exportPayload=parts.join('');globalThis.exportType=opts.type;}};globalThis.URL={createObjectURL:()=> 'blob:test-local-backup',revokeObjectURL:()=>{globalThis.backupRevoked=true;}};");
 h.click('[data-page="settings"]');
 h.click('[data-action="backup-export"]');
 const json=h.eval('globalThis.exportPayload');
 assert.ok(json,'backup export must produce downloadable JSON contents');
 assert.match(h.eval('globalThis.exportType'),/application\/json/);
 const saved=JSON.parse(json);
 assert.deepEqual(withoutLiveTurnClock(saved).active,withoutLiveTurnClock(expected).active);
 assert.equal(saved.active.turnClock?.signature,expected.active.turnClock?.signature,'backup keeps the same seat/phase clock');
 assert.ok(saved.active.turnClock.remainingMs<=expected.active.turnClock.remainingMs,'export cannot reset a running turn clock');
 assert.deepEqual(saved.records,expected.records);
 assert.deepEqual(saved.favorites,expected.favorites);
 assert.deepEqual(saved.profile,expected.profile);
 assert.equal(saved.version,1);
 assert.deepEqual(h.errors,[]);
});
test('M1 backup: confirmed import restores mid-game session, results, profile and favorites after cold reload',async()=>{
 const {expected}=seededMatch();
 const targetStorage=new Map(),h=harness(targetStorage);
 h.eval("createGame('chess')");
 const replaced=JSON.parse(targetStorage.get(KEY));
 assert.equal(replaced.active.id,'chess');
 await chooseImport(h,JSON.stringify(expected));
 assert.equal(h.document.querySelector('dialog').open,true);
 assert.ok(h.document.querySelector('[data-action="backup-confirm-import"]'));
 assert.equal(JSON.parse(targetStorage.get(KEY)).active.id,'chess','must not overwrite before confirmation');
 h.click('[data-action="backup-confirm-import"]');
 assert.equal(JSON.parse(targetStorage.get(KEY)).active.id,'tarneeb');
 const next=harness(targetStorage);
 assert.ok(next.document.querySelector('[data-action="resume"]'));
 next.click('[data-action="resume"]');
 assert.equal(next.document.body.dataset.activeGame,'tarneeb');
 assert.deepEqual(next.state(),expected.active.state);
 assert.deepEqual(JSON.parse(next.eval('JSON.stringify(data.records)')),expected.records);
 assert.deepEqual(JSON.parse(next.eval('JSON.stringify(data.favorites)')),expected.favorites);
 assert.deepEqual(next.errors,[]);
});
test('M1 backup: cancel and malformed, unsupported or oversized imports never erase current game',async()=>{
 const {h,storage,expected}=seededMatch();
 const original=storage.get(KEY);
 await chooseImport(h,JSON.stringify({...expected,active:{id:'chess',state:{kind:'chess',phase:'play'}}}));
 assert.equal(h.document.querySelector('dialog').open,true);
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(withoutLiveTurnClock(storage.get(KEY)),withoutLiveTurnClock(original),'cancelled import must not mutate game, results or settings');
 for(const raw of ['{invalid','[]',JSON.stringify({...expected,version:99})]){
  await chooseImport(h,raw);
  assert.deepEqual(withoutLiveTurnClock(storage.get(KEY)),withoutLiveTurnClock(original));
  assert.equal(h.document.querySelector('dialog').open,false);
 }
 await chooseImport(h,JSON.stringify(expected),6*1024*1024);
 assert.deepEqual(withoutLiveTurnClock(storage.get(KEY)),withoutLiveTurnClock(original));
 assert.equal(h.document.querySelector('dialog').open,false);
 assert.deepEqual(h.errors,[]);
});
test('M1 backup: imported damaged settings are normalized without discarding legitimate progress',async()=>{
 const {expected}=seededMatch();
 const broken={...expected,profile:{name:900,speed:'Infinity',theme:[],cardStyle:{},handOrder:'other',sound:'yes'},favorites:['chess',5,null,'unknown','tarneeb'],records:[null,12,...expected.records]};
 const storage=new Map(),h=harness(storage);
 await chooseImport(h,JSON.stringify(broken));
 h.click('[data-action="backup-confirm-import"]');
 const restored=JSON.parse(storage.get(KEY));
 assert.equal(restored.active.id,'tarneeb');
 assert.deepEqual(restored.active.state,expected.active.state);
 assert.equal(restored.profile.name,'إبراهيم');
 assert.equal(restored.profile.speed,850);
 assert.equal(restored.profile.theme,'emerald');
 assert.deepEqual(restored.favorites,['chess','tarneeb']);
 assert.deepEqual(restored.records,expected.records);
 assert.deepEqual(h.errors,[]);
});
