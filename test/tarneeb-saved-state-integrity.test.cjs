'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Tarneeb=require('../src/engines/tarneeb');
const app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const begin=app.indexOf('function restoreData(');
const end=app.indexOf('try{const raw=localStorage.getItem(KEY)',begin);
assert.ok(begin>=0&&end>begin,'restoreData function not found in app');
const defaultData=()=>({version:1,profile:{
 name:'إبراهيم',speed:850,sound:true,theme:'emerald',
 cardStyle:'classic',largeCards:false,handOrder:'suit'
},records:[],favorites:[],active:null});
const catalog=[{id:'tarneeb',engine:'tarneeb'},{id:'trix',engine:'trix'}];
const restore=new Function('defaultData','Catalog','Tarneeb',
 app.slice(begin,end)+';return restoreData;')(defaultData,catalog,Tarneeb);
const rnd=()=>0.42;
const game=()=>Tarneeb.create({dealer:3,rand:rnd});
const wrap=(state,extra={})=>({version:1,profile:{name:'Test player'},favorites:[],
 records:[{id:'tarneeb',won:true}],active:{id:'tarneeb',key:'saved',state},...extra});
const copy=x=>JSON.parse(JSON.stringify(x));

test('Tarneeb save validator accepts all real bid, trump, play, collect, roundEnd and over phases',()=>{
 const s=game();
 assert.equal(Tarneeb.validSaved(copy(s)),true,'fresh auction');
 Tarneeb.bid(s,0,13);
 assert.equal(Tarneeb.validSaved(copy(s)),true,'after bid 13');
 Tarneeb.trump(s,0,'S');
 assert.equal(Tarneeb.validSaved(copy(s)),true,'after trump');
 let rounds=0,steps=0;
 while(s.phase!=='over'&&steps++<10000){
  assert.equal(Tarneeb.validSaved(copy(s)),true,'saved phase '+s.phase+' round '+s.round);
  if(s.phase==='roundEnd'){rounds++;Tarneeb.next(s,rnd);}
  else Tarneeb.bot(s,rnd);
 }
 assert.equal(s.phase,'over','full saved match must terminate');
 assert.equal(Tarneeb.validSaved(copy(s)),true,'finished match');
 const wrongWinner=copy(s);
 wrongWinner.winners=s.winners[0]===0?[1,3]:[0,2];
 assert.equal(Tarneeb.validSaved(wrongWinner),false,
  'forged terminal winner must not be restored');
 assert.ok(rounds>=1);
});

test('Tarneeb save validator detects malformed cards, duplicates, false trick totals and invalid scores',()=>{
 const s=game();
 const corruptions=[
  o=>{o.hands[1]=null;},
  o=>{o.hands[0][0]=null;},
  o=>{o.hands[0][0]={id:'H99',s:'H',r:99};},
  o=>{o.hands[0][0]=o.hands[1][0];},
  o=>{o.hands[0].pop();},
  o=>{o.scores=[Infinity,0];},
  o=>{o.round=-1;},
  o=>{o.turn=4;},
  o=>{o.bid=100;},
  o=>{o.tricks=[12,2];},
  o=>{o.passed=[1,1];},
  o=>{o.history=[{round:999,bid:7}];},
  o=>{o.phase='unknown';}
 ];
 for(const mutate of corruptions){
  const broken=copy(s);mutate(broken);
  assert.equal(Tarneeb.validSaved(broken),false,'invalid snapshot must be rejected: '+mutate);
 }
 assert.equal(Tarneeb.validSaved(null),false);
 assert.equal(Tarneeb.validSaved({}),false);
});

test('Tarneeb broken localStorage/backup session is discarded without deleting user records or profile',()=>{
 const s=game(),broken=copy(s);broken.phase='play';broken.trump='S';
 broken.bid=7;broken.bidder=0;broken.turn=1;broken.hands[1]=null;
 const restored=restore(wrap(broken));
 assert.equal(restored.active,null,'invalid saved game must never reach render/bot loop');
 assert.equal(restored.records.length,1,'past results are still preserved');
 assert.equal(restored.profile.name,'Test player','player profile preserved');
 assert.equal(restored.version,1);
});

test('Tarneeb valid mid-trick save round-trips unchanged; other games retain restore policy',()=>{
 const s=game();
 Tarneeb.bid(s,0,13);Tarneeb.trump(s,0,'H');
 Tarneeb.play(s,0,Tarneeb.legal(s,0)[0]);
 assert.equal(s.phase,'play');assert.equal(s.trick.length,1);
 assert.equal(Tarneeb.validSaved(copy(s)),true);
 const restored=restore(wrap(copy(s)));
 assert.deepEqual(restored.active.state,s,'valid mid-trick save must be unchanged');
 const other={kind:'trix',phase:'play',sample:123};
 const otherSave={...wrap(s),active:{id:'trix',key:'legacy',state:other}};
 assert.deepEqual(restore(otherSave).active.state,other,'other games are not modified');
});

test('Tarneeb validator accepts legal fourth-pass redeal as a fresh unscored round',()=>{
 const s=game();for(let n=0;n<4;n++)Tarneeb.bid(s,s.turn,null,rnd);
 assert.equal(s.round,2);assert.deepEqual(s.history,[]);
 assert.equal(Tarneeb.validSaved(copy(s)),true);
});


test('Tarneeb saved state rejects forged seat ownership, turn, trick order and damaged score rows',()=>{
 const s=game();
 Tarneeb.bid(s,0,13);Tarneeb.trump(s,0,'S');
 Tarneeb.play(s,0,Tarneeb.legal(s,0)[0]);
 assert.equal(Tarneeb.validSaved(copy(s)),true,'untouched one-card trick');
 const changes=[
  o=>o.hands[0].push(o.hands[1].pop()),
  o=>{o.turn=0;},
  o=>{o.trick[0].p=1;},
  o=>{o.lastTrick=[{p:0,card:null}];}
 ];
 for(const change of changes){
  const bad=copy(s);change(bad);
  assert.equal(Tarneeb.validSaved(bad),false,
   'forged partial-trick save must be discarded: '+change);
 }
 let steps=0;
 while(s.phase!=='roundEnd'&&s.phase!=='over'&&steps++<300){
  Tarneeb.bot(s,rnd);
 }
 assert.ok(['roundEnd','over'].includes(s.phase),'first scored round should terminate');
 assert.equal(Tarneeb.validSaved(copy(s)),true,'completed round is valid');
 for(const change of [
  o=>{o.history[0].delta=null;},
  o=>{o.history[0].delta[0]+=1;},
  o=>{o.history[0].scores[0]+=1;},
  o=>{o.history[0].trump='INVALID';}
 ]){
  const bad=copy(s);change(bad);
  assert.equal(Tarneeb.validSaved(bad),false,'damaged historical score must be rejected');
 }
});

test('Tarneeb saved auction rejects objects, fake entries, repeated passes and non-rising bids',()=>{
 const s=game();
 const mutations=[
  o=>{o.auction={length:1};},
  o=>{o.auction=[null];},
  o=>{o.auction=[{p:0,bid:7},{p:1,bid:7}];},
  o=>{o.auction=[{p:0,bid:7},{p:1,bid:null},{p:1,bid:8}];},
  o=>{o.auction=[{p:0,bid:50}];}
 ];
 for(const mutate of mutations){
  const wrong=copy(s);mutate(wrong);
  assert.equal(Tarneeb.validSaved(wrong),false,
   'corrupted auction must not crash UI map(): '+mutate);
 }
 Tarneeb.bid(s,0,7);Tarneeb.bid(s,1,null);Tarneeb.bid(s,2,8);
 assert.equal(Tarneeb.validSaved(copy(s)),true,'real increasing auction');
 const older=copy(s);delete older.auction;
 assert.equal(Tarneeb.validSaved(older),true,
  'legacy saved rounds without auction transcript are still supported');
});

test('Tarneeb personal trick counts survive save and reject forged ownership or impossible totals',()=>{
 const s=game();
 Tarneeb.bid(s,0,13);Tarneeb.trump(s,0,'H');
 while(s.tricks[0]+s.tricks[1]<1){
  if(s.phase==='collect')throw Error('Unexpected collection before first check');
  Tarneeb.bot(s,rnd);
 }
 assert.equal(s.phase,'collect');
 assert.equal(s.personalTricks.reduce((a,b)=>a+b,0),1);
 assert.equal(Tarneeb.validSaved(copy(s)),true);
 const restored=restore(wrap(copy(s)));
 assert.deepEqual(restored.active.state.personalTricks,s.personalTricks);
 const forged=copy(s);
 forged.personalTricks=[13,0,0,0];
 assert.equal(Tarneeb.validSaved(forged),false,'forged solo sweep must be rejected');
 const legacy=copy(s);
 delete legacy.personalTricks;
 assert.equal(Tarneeb.validSaved(legacy),true,
  'pre-upgrade saved rounds without personal counts must still open');
});

test('Tarneeb history records individual 13-sweep scoring version without changing old history format',()=>{
 const s=game();
 Tarneeb.bid(s,0,13);Tarneeb.trump(s,0,'H');
 let steps=0;
 while(!['roundEnd','over'].includes(s.phase)&&steps++<300){
  Tarneeb.bot(s,rnd);
 }
 assert.ok(s.history.length===1);
 const h=s.history[0];
 assert.equal(h.scoringRule,'individual-13-v3');
 assert.deepEqual(h.personalTricks,s.personalTricks);
 assert.equal(h.personalTricks.reduce((a,b)=>a+b,0),13);
 assert.equal(Tarneeb.validSaved(copy(s)),true);
});
