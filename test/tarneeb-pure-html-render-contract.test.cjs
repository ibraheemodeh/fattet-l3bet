'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Cards=require('../src/engines/cards');
const Tarneeb=require('../src/engines/tarneeb');

// Executes the actual app HTML-generating functions without requiring a DOM or npm UI packages.
// Still not equivalent to a Chrome/Edge click-through.
const src=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
function getFunction(name,next){
 const start=src.indexOf('function '+name+'('),end=src.indexOf('function '+next+'(',start);
 assert.ok(start>=0&&end>start,'app render function '+name+' not found');
 return src.slice(start,end);
}
const names=['أنت','عمر','ليان','سامي'],name=p=>names[p],esc=v=>String(v);
const center=new Function('s','C','Individual','Trix','name','esc','card','sequenceBoard',
 getFunction('trickCenter','sequenceBoard')+'; return trickCenter(s);');
const result=new Function('s','name','esc','scores','active',
 getFunction('resultView','gameView')+'; return resultView(s);');
const renderCenter=s=>center(s,Cards,{}, {labels:{}},name,esc,c=>'<button>'+c.id+'</button>',()=>'');

test('Tarneeb bid buttons show literal 7-to-13 tricks with no external DOM dependency',()=>{
 const s=Tarneeb.create({dealer:3,rand:()=>0.27}),html=renderCenter(s);
 const found=[...html.matchAll(/<button data-bid="(\d+)"[^>]*><strong>(\d+)<\/strong><small>(لمّات|كبّوت)<\/small><\/button>/g)];
 assert.equal(found.length,7);
 found.forEach((x,i)=>{
  assert.equal(+x[1],i+7);assert.equal(+x[2],i+7);assert.equal(x[3],i===6?'كبّوت':'لمّات');
 });
 assert.match(html,/كبّوت/);
 assert.doesNotMatch(html,/tarneeb-auction-log/,'auction must not display before first action');
});
test('Tarneeb in-game bid/pass transcript is readable and removes invalid bid options',()=>{
 const s=Tarneeb.create({dealer:3,rand:()=>0.27});
 Tarneeb.bid(s,0,7);Tarneeb.bid(s,1,null);
 let html=renderCenter({...s,turn:0});
 assert.match(html,/role="log"/);assert.match(html,/أنت: طلب 7/);
 assert.match(html,/عمر: باس/);
 assert.match(html,/<button data-bid="7"[^>]*disabled/);
 assert.match(html,/<button data-bid="8"/);
 assert.doesNotMatch(html,/data-bid="8"[^>]*disabled/);
});
test('Tarneeb source renders the trumpet choice after full Kabbout bid',()=>{
 const s=Tarneeb.create({dealer:3,rand:()=>0.27});
 Tarneeb.bid(s,0,13);
 let html=renderCenter(s);
 assert.match(html,/اختار الطرنيب/);
 for(const suit of Cards.suits)assert.ok(html.includes('data-trump="'+suit+'"'));
});
test('Tarneeb HTML end-of-round summary reports bidding player, promised and taken tricks',()=>{
 const s=Tarneeb.create({dealer:3,rand:()=>0.27});
 s.bidder=0;s.bid=7;s.tricks=[7,6];s.trump='H';Tarneeb.scoreRound(s);
 const html=result(s,name,esc,()=>'<span>7:0</span>',{id:'tarneeb'});
 assert.match(html,/أنت طلب 7 لمات، جمع فريقه 7 لمات/);
 assert.match(html,/آخر جولة:/);assert.match(html,/الجولة التالية/);
 assert.match(html,/\+7 \/ 0/);
});
