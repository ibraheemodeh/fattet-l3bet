'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Cards=require('../src/engines/cards.js');
const Trix=require('../src/engines/trix.js');
const Catalog=require('../src/catalog.js');
const app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8').replace(/^import[^\n]*\n/,'');
const unused=['Tarneeb','Domino','Sevens','Oldmaid','Mines','Snakes','Solitaire','Individual','Basra','Spider','Penalties','Auction','Baloot','Rummy','Concan','Oono','Tonj','PropertyDeal','Dama','Backgammon','Race','Ronda'];
function boot(storage){
 const errors=[],events={},elements={};
 for(const selector of ['#app','#dialog','#toast'])elements[selector]={
  innerHTML:'',textContent:'',open:false,classList:{add(){},remove(){}},
  addEventListener(){},close(){this.open=false},showModal(){this.open=true}
 };
 const document={body:{dataset:{}},querySelector:q=>elements[q],querySelectorAll:()=>[],addEventListener:(n,cb)=>{events[n]=cb}};
 const localStorage={getItem:k=>storage[k]??null,setItem:(k,v)=>{storage[k]=String(v)}};
 // Emulate real timer ordering (bot reply before 20s seat deadline).
 // The old fake executed callbacks immediately in insertion order, so it
 // could spin indefinitely on the new legal 20s turn clock.
 const timers=new Map();let id=0,now=1000000;
 class TestDate extends Date{static now(){return now;}}
 const env={globalThis:{Cards,Trix},document,window:{},localStorage,Date:TestDate,
  setTimeout:(fn,delay=0)=>{const ms=Number(delay)||0;timers.set(++id,{fn,due:now+Math.max(0,ms)});return id;},
  clearTimeout:key=>timers.delete(key),
  Catalog,Trix,MoreViews:{supported:[]},Chess:class{},console:{error:e=>errors.push(String(e))}};
 for(const name of unused)env[name]={};
 new Function(...Object.keys(env),app)(...Object.values(env));
 return {
  errors,
  html:()=>elements['#app'].innerHTML,
  state:()=>JSON.parse(storage['fattet-l3bet-v1']||'{}').active?.state,
  records:()=>JSON.parse(storage['fattet-l3bet-v1']||'{}').records,
  click:data=>events.click({target:{closest:()=>({dataset:data,disabled:false})},preventDefault(){}}),
  tick:()=>{const sorted=[...timers.entries()].sort((a,b)=>a[1].due-b[1].due||a[0]-b[0]);if(!sorted.length)return false;
   const [key,task]=sorted[0];timers.delete(key);now=Math.max(now,task.due);task.fn();return true}
 };
}
test('original app.js: 50 full human-bot Trix Complex matches, 750+ app reloads, private hands',()=>{
 let reloads=0,clicks=0;const phases=new Set();
 for(let match=0;match<50;match++){
  const storage={};let ui=boot(storage);ui.click({launch:'trix-complex'});
  let steps=0;
  while(ui.state()?.phase!=='over'&&steps++<7000){
   let s=ui.state();phases.add(s.phase);
   assert.deepEqual(ui.errors,[]);
   assert.ok(ui.html().includes('game-toolbar'),'game UI missing');
   for(let p=1;p<4;p++)for(const c of s.hands[p])
    assert.ok(!ui.html().includes('data-card="'+c.id+'"'),'opponent hand leaked '+c.id);
   if(steps%29===0){
    const before=JSON.stringify(s);ui=boot(storage);
    assert.equal(JSON.stringify(ui.state()),before,'app resume changed game state');
    assert.ok(ui.html().includes('استئناف'),'resume banner absent');
    ui.click({action:'resume'});reloads++;
    assert.ok(ui.html().includes('game-toolbar'),'resume failed');
   }
   s=ui.state();
   if(s.phase==='roundEnd')ui.click({action:'next-round'});
   else if(s.turn===0&&s.phase==='contract')ui.click({contract:s.remaining[0]});
   else if(s.turn===0&&s.phase==='double')ui.click({action:'double'});
   else if(s.turn===0&&['play','sequence'].includes(s.phase)){
    const legal=Trix.legal(s,0);
    ui.click(legal.length?{card:legal[0]}:{action:'pass'});
   }else{assert.ok(ui.tick(),'missing bot timer '+s.phase+'/'+s.turn);continue}
   clicks++;
  }
  assert.equal(ui.state()?.phase,'over','match '+match+' stuck');
  assert.equal(ui.state().history.length,8);
  assert.equal(ui.state().scores.reduce((a,b)=>a+b,0),0);
  assert.equal(ui.records()?.length,1,'completed game should be recorded');
  assert.deepEqual(ui.errors,[]);
 }
 assert.ok(reloads>=750,'insufficient reload coverage');
 assert.ok(clicks>=5000,'insufficient human UI actions');
 for(const p of ['contract','double','play','collect','roundEnd','sequence'])
  assert.ok(phases.has(p),'phase missing '+p);
});
