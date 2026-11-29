'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const file=path.join(__dirname,'../gh-pages/Fattet_L3bet_Offline_Latest_Game04_20261129.html');
test('pinned original HTML: 25 full Trix Complex matches and 250+ simulated restores',()=>{
 const html=fs.readFileSync(file,'utf8');
 assert.ok(html.includes('e0b030be7dead64cd4a645cad3ca24843226131e'));
 const scripts=[...html.matchAll(/<script(?:\s+type="([^"]+)")?>([\s\S]*?)<\/script>/g)];
 assert.equal(scripts.length,23);assert.equal(scripts[22][1],'module');
 assert.ok(!/<script[^>]+\bsrc\s*=/.test(html),'external JS');
 const root={};for(const script of scripts.slice(0,-1))new Function('globalThis',script[2])(root);
 assert.equal(root.Catalog.length,50);
 const keys=Object.keys(root);
 const bootApp=new Function('globalThis','document','window','localStorage','setTimeout','clearTimeout',...keys,'console',scripts[22][2]);
 function boot(storage){
  const events={},errors=[],dom={};
  for(const key of ['#app','#toast','#dialog'])dom[key]={innerHTML:'',textContent:'',open:false,classList:{add(){},remove(){}},addEventListener(){},close(){this.open=false},showModal(){this.open=true}};
  const document={body:{dataset:{}},querySelector:key=>dom[key],querySelectorAll:()=>[],addEventListener:(event,handler)=>{events[event]=handler}};
  const localStorage={getItem:key=>storage[key]??null,setItem:(key,value)=>{storage[key]=String(value)}};
  const queue=new Map();let id=0;
  bootApp(root,document,{},localStorage,fn=>{queue.set(++id,fn);return id},id=>queue.delete(id),...keys.map(key=>root[key]),{error:message=>errors.push(String(message))});
  return {
   errors,html:()=>dom['#app'].innerHTML,
   state:()=>JSON.parse(storage['fattet-l3bet-v1']||'{}').active?.state,
   records:()=>JSON.parse(storage['fattet-l3bet-v1']||'{}').records,
   click:data=>events.click({target:{closest:()=>({dataset:data,disabled:false})},preventDefault(){}}),
   tick:()=>{const a=queue.entries().next();if(a.done)return false;const [id,fn]=a.value;queue.delete(id);fn();return true}
  };
 }
 let steps=0,actions=0,restores=0;const phases=new Set();
 for(let match=0;match<25;match++){
  const storage={};let ui=boot(storage);ui.click({launch:'trix-complex'});let n=0;
  while(ui.state()?.phase!=='over'&&n++<7500){
   let s=ui.state();assert.ok(s);phases.add(s.phase);
   assert.ok(ui.html().includes('game-toolbar'));
   assert.deepEqual(ui.errors,[]);
   if(s.closedDoubling&&s.phase==='double'&&s.doubledTurns<4)assert.deepEqual(s.doubles,{});
   for(let player=1;player<4;player++)for(const card of s.hands[player])
    assert.ok(!ui.html().includes('data-card="'+card.id+'"'),'opponent card leaked');
   if(n%41===0&&s.phase!=='roundEnd'){
    const before=JSON.stringify(s);ui=boot(storage);
    assert.equal(JSON.stringify(ui.state()),before);
    assert.ok(ui.html().includes('استئناف'));
    ui.click({action:'resume'});restores++;
   }
   s=ui.state();
   if(s.phase==='roundEnd'){ui.click({action:'next-round'});actions++}
   else if(s.turn===0&&s.phase==='contract'){ui.click({contract:s.remaining[0]});actions++}
   else if(s.turn===0&&s.phase==='double'){ui.click({action:'double'});actions++}
   else if(s.turn===0&&['play','sequence'].includes(s.phase)){
    const legal=root.Trix.legal(s,0);ui.click(legal.length?{card:legal[0]}:{action:'pass'});actions++
   }else assert.ok(ui.tick(),'missing bot timer');
   assert.deepEqual(ui.errors,[]);
  }
  const final=ui.state();assert.equal(final?.phase,'over');
  assert.equal(final.history.length,8);assert.equal(final.scores.reduce((a,v)=>a+v,0),0);
  assert.equal(ui.records().length,1);
  assert.equal(!!ui.records()[0].draw,!!final.draw);
  steps+=n;
 }
 for(const p of ['contract','double','play','collect','roundEnd','sequence'])assert.ok(phases.has(p));
 assert.ok(actions>2500);assert.ok(restores>250);assert.ok(steps>10000);
});
