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

function boot(storage) {
  const errors=[], events={}, elements={};
  for (const selector of ['#app','#dialog','#toast'])
    elements[selector]={
      innerHTML:'',textContent:'',open:false,
      classList:{add(){},remove(){}},addEventListener(){},
      close(){this.open=false;},showModal(){this.open=true;}
    };
  const document={
    body:{dataset:{}}, querySelector:q=>elements[q], querySelectorAll:()=>[],
    addEventListener:(event,callback)=>{events[event]=callback;}
  };
  const localStorage={
    getItem:key=>storage[key]??null,
    setItem:(key,value)=>{storage[key]=String(value);}
  };
  const timers=new Map(); let nextId=0;
  const env={
    globalThis:{Cards,Trix},document,window:{},localStorage,
    setTimeout:callback=>{timers.set(++nextId,callback);return nextId;},
    clearTimeout:id=>timers.delete(id),
    Catalog,Trix,MoreViews:{supported:[]},Chess:class{},
    console:{error:error=>errors.push(String(error))}
  };
  for (const name of unused)env[name]={};
  new Function(...Object.keys(env),app)(...Object.values(env));
  return {
    errors, html:()=>elements['#app'].innerHTML,
    click:dataset=>events.click({
      target:{closest:()=>({dataset,disabled:false})},
      preventDefault(){}
    }),
    state:()=>JSON.parse(storage['fattet-l3bet-v1']).active?.state,
    records:()=>JSON.parse(storage['fattet-l3bet-v1']).records
  };
}

const scenarios=[
  {name:'individual two-leader draw',variant:'trix-complex',
   partner:false,pre:[-50,-150,-150,-150],draw:true,won:false,winners:[0,1]},
  {name:'individual unique human victory',variant:'trix-complex',
   partner:false,pre:[0,-200,-200,-100],draw:false,won:true,winners:[0]},
  {name:'winning partners are not a draw',variant:'trix-complex-partner',
   partner:true,pre:[-20,-180,-160,-140],draw:false,won:true,winners:[0,2]},
  {name:'equal partnership totals are a draw',variant:'trix-complex-partner',
   partner:true,pre:[0,-200,-250,-50],draw:true,won:false,winners:[0,1,2,3]}
];

for (const example of scenarios) {
  test('original app.js records the correct result: '+example.name,()=>{
    const s=Trix.create({
      variant:example.variant,complex:true,partner:example.partner,rand:()=>0.5
    });
    // At the last move of the final (eighth) contract. Other players have
    // already finished: player 1 received 200, player 2 received 150.
    // Human finishes third for 100, last player receives 50 automatically.
    s.kingdom=4;s.round=8;s.remaining=[];s.phase='sequence';
    s.contract='sequence';s.turn=0;s.finished=[1,2];
    s.delta=[0,200,150,0];s.scores=[...example.pre];s.board={};
    s.hands=[[{id:'H11',s:'H',r:11}],[],[],[]];
    assert.equal(s.scores.reduce((sum,n)=>sum+n,0),-500);

    const storage={'fattet-l3bet-v1':JSON.stringify({
      version:1,profile:{name:'Tester',speed:850,sound:false},
      records:[],favorites:[],
      active:{id:example.variant,key:example.name,recorded:false,state:s}
    })};
    const ui=boot(storage);
    assert.ok(ui.html().includes('استئناف'),'resume banner missing');
    ui.click({action:'resume'});
    assert.ok(ui.html().includes('game-toolbar'),'resume failed');
    ui.click({card:'H11'});
    assert.equal(ui.state().phase,'over');
    // Original product UI: a finished draw is NOT an unfinished session or victory.
    const html=ui.html();
    if(example.draw){
      assert.ok(html.includes('تعادل، انتهت المباراة'),'draw must say match finished');
      assert.ok(html.includes('<span class="result-medal">◇</span>'),'draw must not show win trophy');
    }else if(example.won){
      assert.ok(html.includes('مبروك، الفوز إلك!'),'human winner title missing');
      assert.ok(html.includes('<span class="result-medal">♜</span>'),'human win medal missing');
    }
    assert.deepEqual(ui.state().winners,example.winners);
    assert.equal(ui.state().draw,example.draw);
    assert.equal(ui.state().scores.reduce((sum,n)=>sum+n,0),0);
    assert.equal(ui.records().length,1,'a finished match must be recorded once');
    assert.equal(ui.records()[0].draw,example.draw);
    assert.equal(ui.records()[0].won,example.won);
    assert.deepEqual(ui.errors,[],'original app render failed');
  });
}
