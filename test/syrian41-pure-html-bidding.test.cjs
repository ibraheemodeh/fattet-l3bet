'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Cards=require('../src/engines/cards');
const Individual=require('../src/engines/individual');

const app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const start=app.indexOf('function trickCenter(s)');
const end=app.indexOf('function sequenceBoard(s)',start);
assert.ok(start>=0&&end>start,'Missing center renderer in current source');
const render=new Function('s','C','Individual','Trix','name','esc','card','sequenceBoard',
 app.slice(start,end)+'; return trickCenter(s);');
const names=['أنت','عمر','ليان','سامي'];
const screen=s=>render(s,Cards,Individual,{},p=>names[p],v=>String(v),()=>'',()=>'');

test('Syrian 41 real renderer offers a single personal bid from 2 through 13 and exposes trump from final dealer card',()=>{
 const s=Individual.create({variant:'syrian',dealer:3,rand:()=>0.29});
 const html=screen(s);
 const bids=[...html.matchAll(/data-individual-bid="(\d+)"/g)].map(m=>+m[1]);
 assert.deepEqual(bids,Array.from({length:12},(_,i)=>i+2));
 assert.match(html,/الحد الأدنى لمجموع الطلبات 11/);
 assert.ok(html.includes('الورقة المكشوفة'));
 assert.ok(html.includes(Cards.symbol[s.revealed.s]));
 assert.ok(html.includes(Cards.symbol[s.trump]));
});
test('Syrian 41 real renderer hides bid controls while waiting for other players',()=>{
 const s=Individual.create({variant:'syrian',dealer:3,rand:()=>0.29});
 Individual.bid(s,0,3);
 const html=screen(s);
 assert.ok(html.includes('عمر يختار طلبه'));
 assert.doesNotMatch(html,/data-individual-bid=/);
});
test('Syrian 41 real renderer exposes redeal counter after all four players bid below minimum',()=>{
 const s=Individual.create({variant:'syrian',dealer:3,rand:()=>0.29});
 for(let i=0;i<4;i++)Individual.bid(s,s.turn,2,()=>0.41);
 const html=screen(s);
 assert.match(html,/أعيد التوزيع 1 مرة/);
 assert.equal([...html.matchAll(/data-individual-bid="(\d+)"/g)].length,12);
});
test('Syrian 41 web entry selects a random initial dealer unless an explicit test override disables it',()=>{
 const {harness}=require('./harness.cjs');
 const h=harness();
 h.eval("createGame('syrian')");
 assert.equal(h.state().variant,'syrian');
 assert.equal(h.state().randomDealer,true,'normal UI start must draw a random dealer');
 h.eval("createGame('syrian',{randomDealer:false})");
 assert.equal(h.state().randomDealer,false,'explicit test override must disable random dealer');
 assert.equal(h.state().dealer,3,'fixed dealer must be seat 3');
 assert.deepEqual(h.errors,[]);
});
