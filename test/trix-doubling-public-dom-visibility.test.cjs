'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Cards=require('../src/engines/cards.js');
const Trix=require('../src/engines/trix.js');
const Catalog=require('../src/catalog.js');
const script=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8').replace(/^import[^\n]*\n/,'');
const unused=['Tarneeb','Domino','Sevens','Oldmaid','Mines','Snakes','Solitaire','Individual','Basra','Spider','Penalties','Auction','Baloot','Rummy','Concan','Oono','Tonj','PropertyDeal','Dama','Backgammon','Race','Ronda'];

function boot(state){
  const key='fattet-l3bet-v1';
  const storage={[key]:JSON.stringify({
    version:1,profile:{name:'QA HUMAN',speed:850,sound:false,theme:'emerald',cardStyle:'classic',largeCards:false,handOrder:'suit'},
    records:[],favorites:[],active:{id:state.variant,key:'trix-double-dom-qa',recorded:false,state}
  })};
  const events={},elements={};
  for(const selector of ['#app','#dialog','#toast']) elements[selector]={
    innerHTML:'',textContent:'',open:false,classList:{add(){},remove(){}},
    addEventListener(){},close(){this.open=false},showModal(){this.open=true}
  };
  const document={body:{dataset:{}},querySelector:q=>elements[q],querySelectorAll:()=>[],addEventListener:(event,fn)=>{events[event]=fn}};
  const localStorage={getItem:k=>storage[k]??null,setItem:(k,v)=>{storage[k]=String(v)}};
  const queue=new Map();let counter=0;
  const env={globalThis:{Cards,Trix},document,window:{},localStorage,
    setTimeout:fn=>{queue.set(++counter,fn);return counter},clearTimeout:k=>queue.delete(k),
    Catalog,Trix,MoreViews:{supported:[]},Chess:class{},console:{error:e=>{throw Error(String(e))}}};
  for(const n of unused)env[n]={};
  new Function(...Object.keys(env),script)(...Object.values(env));
  const click=data=>events.click({target:{closest:()=>({dataset:data,disabled:false})},preventDefault(){}});
  click({action:'resume'});
  return {html:()=>elements['#app'].innerHTML,
    state:()=>JSON.parse(storage[key]).active.state};
}
function initial(variant,complex,closed){
  const state=Trix.create({variant,complex,partner:variant.endsWith('partner'),closedDoubling:closed,rand:()=>0.5});
  const pins=new Set(['H7','H13']);
  for(const id of pins){
    const owner=state.hands.findIndex(h=>h.some(c=>c.id===id));
    if(owner!==0){
      const from=state.hands[owner].findIndex(c=>c.id===id);
      const to=state.hands[0].findIndex(c=>!pins.has(c.id));
      assert.notEqual(to,-1);
      [state.hands[0][to],state.hands[owner][from]]=[state.hands[owner][from],state.hands[0][to]];
    }
  }
  assert.equal(new Set(state.hands.flat().map(c=>c.id)).size,52);
  state.king=0;state.turn=0;
  Trix.choose(state,0,complex?'complex':'king');
  assert.equal(state.phase,'double');
  Trix.double(state,0,['H13']);
  return state;
}
for(const variant of ['trix-partner','trix']){
  test(variant+' open doubling appears immediately with owner, survives JSON reload and clears on next contract',()=>{
    const state=initial(variant,false,false);
    assert.equal(state.phase,'double');assert.equal(state.doubles.H13,0);
    const ui=boot(JSON.parse(JSON.stringify(state)));
    assert.match(ui.html(),/data-doubled-card="H13"/);
    assert.match(ui.html(),/class="trix-doubled-cards"/);
    assert.doesNotMatch(ui.html(),/التدبيل المعلن/);
    assert.match(ui.html(),/data-trix-doubled-hand="H13"/);
    assert.match(ui.html(),/class="[^"]*trix-card-doubled/);
    assert.match(ui.html(),/QA HUMAN/);
    assert.match(boot(JSON.parse(JSON.stringify(ui.state()))).html(),/data-doubled-card="H13"/);
    for(let i=1;i<4;i++)Trix.double(state,state.turn,[]);
    assert.equal(state.phase,'play');
    assert.match(boot(state).html(),/data-doubled-card="H13"/);
    state.phase='roundEnd';Trix.next(state,()=>0.5);
    assert.equal(state.phase,'contract');
    assert.doesNotMatch(boot(state).html(),/data-doubled-card="H13"/);
  });
}
for(const variant of ['trix-complex','trix-complex-partner']){
  test(variant+' sealed doubling is absent from player-facing HTML before reveal, then announced on play',()=>{
    const state=initial(variant,true,true);
    assert.equal(state.phase,'double');assert.equal(state.pendingDoubles.H13,0);
    assert.deepEqual(state.doubles,{});
    assert.doesNotMatch(boot(JSON.parse(JSON.stringify(state))).html(),/data-doubled-card="H13"/);
    assert.doesNotMatch(boot(JSON.parse(JSON.stringify(state))).html(),/trix-doubled-cards|trix-card-doubled|data-trix-doubled-hand/);
    for(let i=1;i<4;i++){
      Trix.double(state,state.turn,[]);
      if(i<3)assert.doesNotMatch(boot(JSON.parse(JSON.stringify(state))).html(),/data-doubled-card="H13"/);
    }
    assert.equal(state.phase,'play');
    assert.deepEqual(state.pendingDoubles,{});
    assert.equal(state.doubles.H13,0);
    const revealed=boot(JSON.parse(JSON.stringify(state))).html();
    assert.match(revealed,/data-doubled-card="H13"/);
    assert.match(revealed,/class="trix-doubled-cards"/);
    assert.doesNotMatch(revealed,/التدبيل المعلن/);
    assert.match(revealed,/data-trix-doubled-hand="H13"/);
    assert.match(revealed,/ورقة مدبّلة/);
    assert.match(revealed,/QA HUMAN/);
  });
}

test('revealed doubled card itself glows in played trick, and only after public reveal',()=>{
 const state=initial('trix-complex',true,true);
 const before=boot(JSON.parse(JSON.stringify(state))).html();
 assert.doesNotMatch(before,/trix-card-doubled|data-doubled-card|data-trix-doubled-played/);
 for(let i=1;i<4;i++)Trix.double(state,state.turn,[]);
 assert.equal(state.phase,'play');
 assert.equal(state.doubles.H13,0);
 const index=state.hands[0].findIndex(c=>c.id==='H13');
 const heartKing=state.hands[0].splice(index,1)[0];
 state.trick=[{p:0,card:heartKing}];state.turn=1;
 const html=boot(JSON.parse(JSON.stringify(state))).html();
 assert.match(html,/data-trix-doubled-played="H13"/);
 assert.match(html,/data-doubled-card="H13"/);
 assert.match(html,/trix-card-doubled/);
 assert.match(html,/trix-double-mark/);
 assert.doesNotMatch(html,/data-trix-doubled-hand="H13"/);
 assert.doesNotMatch(html,/التدبيل المعلن/);
});

test('public double visual effect uses blue glow and elevated cards including mobile screens',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');
 assert.match(css,/\.playing-card\.trix-card-doubled\s*\{/);
 assert.match(css,/#68c8ff/i);
 assert.match(css,/@keyframes trix-card-blue-pulse/);
 assert.match(css,/\.hand>\.playing-card\.trix-card-doubled\s*\{[^}]*translateY\(calc\(/s);
 assert.match(css,/@media\(max-width:650px\)[\s\S]*\.hand>\.playing-card\.trix-card-doubled/);
 assert.match(css, /prefers-reduced-motion:reduce/);
});
