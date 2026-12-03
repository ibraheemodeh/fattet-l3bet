(function(root){
'use strict';
/* Game02 visual aid only: rules remain in src/engines/individual.js. */
function render(s,C,esc){
 if(!s||s.kind!=='individual'||s.variant!=='syrian')return '';
 const bids=Array.isArray(s.bids)?s.bids:[null,null,null,null];
 const tricks=Array.isArray(s.tricks)?s.tricks:[0,0,0,0];
 const sum=bids.reduce((n,b)=>n+(Number.isInteger(b)?b:0),0);
 const chosen=bids.filter(b=>b!==null).length;
 const tricksDone=tricks.reduce((n,b)=>n+b,0);
 const totalTricks=Math.min(13,tricksDone);
 const round=esc(s.round);
 const dealer=Number.isInteger(s.dealer)?s.dealer:0;
 const trump=C.symbol[s.trump]||'—';
 const revealed=s.revealed?C.label(s.revealed)+' '+(C.symbol[s.revealed.s]||''):'—';
 const ownBid=bids[0]===null?'—':esc(bids[0]);
 const ownTricks=esc(tricks[0]);
 const phase=s.phase==='bid'?'الطلبات':s.phase==='play'?'اللعب':s.phase==='collect'?'حسم اللمة':s.phase==='roundEnd'?'الجولة انتهت':'المباراة انتهت';
 const bidProgress=s.phase==='bid'?chosen+' من ٤ لاعبين':'٤ من ٤ لاعبين';
 const gap=Math.max(0,11-sum);
 const tiles=[
  ['round','الجولة والموزّع',round+' · المقعد '+esc(dealer+1)],
  ['trump','الطرنيب · الورقة المكشوفة',trump+' · '+esc(revealed)],
  ['bids','مجموع الطلبات',esc(sum)+' / ١١ · '+esc(bidProgress)+(s.phase==='bid'&&gap?' · ينقص '+gap:'')],
  ['tricks','اللمّات',esc(totalTricks)+' / ١٣ · لك '+ownTricks+' من طلب '+ownBid],
  ['goal','مرحلة اللعب · الفوز',phase+' · هدف ٤١ + شريك موجب']
 ];
 return '<aside class="syrian41-round-hud" role="group" aria-label="ملخص الجولة في الطرنيب السوري 41">'+
 tiles.map(([key,label,value])=>'<span data-syrian41-hud="'+key+'"><small>'+label+'</small><strong>'+value+'</strong></span>').join('')+
 '</aside>';
}
const api={render};root.Syrian41Hud=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
