'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createApp}=require('../server/multiplayer.cjs');
function minBid(s,game,seat){
 if(game==='syrian')return 2;
 const x=s.scores[seat];return x>=50?5:x>=40?4:x>=30?3:2;
}
function minTotal(s,game){
 const a=Math.max(...s.scores);
 if(game==='syrian')return 11;
 return a>=50?14:a>=40?13:a>=30?12:11;
}
function move(view){
 const s=view.state,game=view.game;
 if(s.phase==='roundEnd')return {type:'next'};
 if(s.turn!==view.seat)throw Error('unresolved bot move in '+game+' phase '+s.phase);
 if(s.phase==='bid'){
   if(game==='tarneeb')return {type:'bid',value:s.bid<13?13:null};
   let bid=minBid(s,game,view.seat);
   if(s.bids.filter(x=>x!==null).length===3)
     bid=Math.max(bid,minTotal(s,game)-s.bids.reduce((a,x)=>a+(x||0),0));
   return {type:'bid',value:Math.min(13,bid)};
 }
 if(s.phase==='trump')return {type:'trump',value:'H'};
 if(s.phase==='contract')return {type:'contract',value:s.remaining[0]};
 if(s.phase==='double')return {type:'double',cards:[]};
 if(s.phase==='sequence')return view.legal.length?
    {type:'card',value:view.legal[0]}:{type:'pass'};
 if(s.phase==='play')return {type:'card',value:view.legal[0]};
 throw Error('unknown state '+s.phase);
}
test('four full server-authoritative online matches against 3 bots; all final win records are consistent',async t=>{
 const {server}=createApp();
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 t.after(()=>new Promise(ok=>server.close(ok)));
 const base='http://127.0.0.1:'+server.address().port;
 const call=async(path,obj)=>{
  const response=await fetch(base+path,{method:'POST',
   headers:{'content-type':'application/json'},body:JSON.stringify(obj)});
  const parsed=await response.json();
  assert.equal(response.status,path==='/api/rooms'?201:200,JSON.stringify(parsed));
  return parsed;
 };
 for(const game of ['tarneeb','syrian','400','trix-complex']){
  const setup=await call('/api/rooms',{game,name:'QA tester'});
  const session=setup.session,code=setup.code;
  let v=await call('/api/rooms/'+code+'/start',{session,bots:true});
  let steps=0,rounds=0;
  while(v.status!=='finished'&&steps++<30000){
   assert.ok(v.state,'missing server state in '+game);
   assert.equal(v.seats.filter(s=>s?.bot).length,3);
   assert.equal(v.state.hands.length,4);
   assert.deepEqual(v.state.hands.slice(1),[[],[],[]],'private opponent cards exposed');
   const before=v.state.history.length,rev=v.revision;
   const a=move(v);
   v=await call('/api/rooms/'+code+'/action',{session,revision:rev,...a});
   assert.equal(v.revision,rev+1);
   rounds+=v.state.history.length-before;
  }
  assert.equal(v.status,'finished','online full game stalled: '+game+' after '+steps+' moves');
  assert.equal(v.state.phase,'over');
  assert.ok(v.state.history.length>=1);
  assert.ok(Array.isArray(v.state.winners)&&v.state.winners.length>0,'missing winners');
  if(game==='trix-complex'){
   // The fourth-place player is auto-finished on the third finish,
   // and may legally retain unplayed cards in the last sequence.
   assert.equal(v.state.finished.length,4,'all four Trix ranks must be assigned');
   assert.ok(v.state.hands[0].length<=13,'invalid final private hand');
  }else assert.equal(v.state.hands.reduce((n,h)=>n+h.length,0),0);
  const reconnect=await call('/api/rooms/'+code+'/view',{session});
  assert.equal(reconnect.status,'finished');
  assert.deepEqual(reconnect.state.scores,v.state.scores);
  assert.deepEqual(reconnect.state.winners,v.state.winners);
  if(game==='trix-complex'){
   assert.equal(v.state.history.length,8,'trix kingdoms incomplete');
   assert.equal(v.state.scores.reduce((a,b)=>a+b,0),0);
  }
  console.log('ONLINE COMPLETE '+game+' rounds='+rounds+' steps='+steps+' winner='+v.state.winners.join(','));
 }
});
