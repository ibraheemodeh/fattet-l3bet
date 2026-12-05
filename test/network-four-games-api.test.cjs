'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createApp}=require('../server/multiplayer.cjs');

async function server(t){
 const {server}=createApp();
 await new Promise((ok,bad)=>server.listen(0,'127.0.0.1',err=>err?bad(err):ok()));
 t.after(()=>new Promise(ok=>server.close(ok)));
 const base='http://127.0.0.1:'+server.address().port;
 async function call(route,payload,expected=200){
  const r=await fetch(base+route,{method:'POST',
   headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
  const data=await r.json();
  assert.equal(r.status,expected,route+' / '+JSON.stringify(data));
  return data;
 }
 return {call,base};
}
const post=(code,suffix)=>'/api/rooms/'+code+'/'+suffix;
async function room(call,game,name='alice'){
 return call('/api/rooms',{game,name},201);
}
async function action(call,s,move){
 return call(post(s.code,'action'),{session:s.session,revision:s.revision,...move});
}
function choose(s){
 const st=s.state;
 if(st.phase==='roundEnd')return {type:'next'};
 if(st.turn!==s.seat)throw Error('bot did not advance to human turn: '+st.phase);
 if(st.phase==='bid'){
  if(s.game==='tarneeb')return {type:'bid',value:13};
  // bidding one legal max 13 prevents low-total redeal
  return {type:'bid',value:13};
 }
 if(st.phase==='trump')return {type:'trump',value:'S'};
 if(st.phase==='contract')return {type:'contract',value:st.remaining[0]};
 if(st.phase==='double')return {type:'double',cards:[]};
 if(st.phase==='sequence')return s.legal.length?{type:'card',value:s.legal[0]}:{type:'pass'};
 if(st.phase==='play')return {type:'card',value:s.legal[0]};
 throw Error('unexpected phase: '+st.phase);
}
test('multiplayer: lobby seats, authentication, private hands, wrong turns, replay conflict, token reconnect',async t=>{
 const {call}=await server(t);
 const a=await room(call,'tarneeb','Alice');
 assert.match(a.session,/^[a-f0-9]{48}$/);
 const b=await call(post(a.code,'join'),{name:'Bob'});
 const c=await call(post(a.code,'join'),{name:'Carla'});
 const d=await call(post(a.code,'join'),{name:'Dani'});
 assert.deepEqual([a.seat,b.seat,c.seat,d.seat],[0,1,2,3]);
 await call(post(a.code,'join'),{name:'Eve'},409);
 await call(post(a.code,'start'),{session:b.session,bots:true},403);
 const began=await call(post(a.code,'start'),{session:a.session,bots:false});
 assert.equal(began.status,'playing');
 assert.equal(began.state.hands[0].length,13);
 for(let seat=1;seat<4;seat++)assert.deepEqual(began.state.hands[seat],[]);
 assert.deepEqual(began.state.handCounts,[13,13,13,13]);
 const seenByB=await call(post(a.code,'view'),{session:b.session});
 assert.equal(seenByB.state.hands[1].length,13);
 assert.deepEqual(seenByB.state.hands[0],[]);
 assert.notDeepEqual(seenByB.state.hands[1],began.state.hands[0]);
 await call(post(a.code,'view'),{session:'guessed-token'},401);
 assert.deepEqual((await call(post(a.code,'view'),{session:a.session})).state.hands[0],began.state.hands[0]);
 const players=[{...a,...began},b,c,d],now=began.state.turn;
 const wrong=(now+1)%4;
 await call(post(a.code,'action'),{session:players[wrong].session,revision:began.revision,type:'bid',value:7},403);
 const move={type:'bid',value:7};
 const good=await call(post(a.code,'action'),{session:players[now].session,revision:began.revision,...move});
 assert.equal(good.revision,began.revision+1);
 await call(post(a.code,'action'),{session:players[now].session,revision:began.revision,...move},409);
 await call(post(a.code,'start'),{session:a.session,bots:true},409);
});
test('multiplayer: all four games run an entire real HTTP-scored round with 1 human + 3 bots',async t=>{
 const {call}=await server(t);
 for(const game of ['tarneeb','syrian','400','trix-complex']){
  const initial=await room(call,game,'QA '+game);
  let s=await call(post(initial.code,'start'),{session:initial.session,bots:true});
  s.session=initial.session;
  let operations=0,prevRevision=s.revision;
  while(s.status==='playing'&&s.state.phase!=='roundEnd'&&operations++<2500){
   assert.equal(s.state.hands.length,4);
   assert.equal(s.state.hands.filter((h,i)=>i!==s.seat&&h.length>0).length,0,'opponent hand leaked in '+game);
   const input=choose(s);
   s=await action(call,s,input);
   s.session=initial.session;
   assert.equal(s.revision,prevRevision+1);
   prevRevision=s.revision;
  }
  assert.ok(operations<2500,'round stalled for '+game);
  assert.ok(s.state.history.length>=1,game+' had no scored round');
  assert.equal(s.state.hands.reduce((n,h)=>n+h.length,0),0,'human still has cards after scored round: '+game);
  assert.ok(['roundEnd','over'].includes(s.state.phase));
  if(game==='trix-complex')assert.equal(s.state.history[0].contract,'complex');
  if(game==='syrian'||game==='400')
    assert.equal(s.state.history.at(-1).tricks.reduce((a,v)=>a+v,0),13);
  if(game==='tarneeb')assert.equal(s.state.history.at(-1).tricks.reduce((a,v)=>a+v,0),13);
  const reconnected=await call(post(initial.code,'view'),{session:initial.session});
  assert.equal(reconnected.revision,s.revision);
  assert.equal(reconnected.state.history.length,s.state.history.length);
 }
});
test('multiplayer: unauthorized join and invalid game rejected; trix closed doubles are never exposed via HTTP',async t=>{
 const {call}=await server(t);
 await call('/api/rooms',{game:'fifth-game',name:'x'},400);
 await call('/api/rooms',{game:'tarneeb',name:' '},400);
 const a=await room(call,'trix-complex','Host'),b=await call(post(a.code,'join'),{name:'Guest'});
 let s=await call(post(a.code,'start'),{session:a.session,bots:true});
 const hostView=await call(post(a.code,'view'),{session:a.session});
 const guestView=await call(post(a.code,'view'),{session:b.session});
 assert.deepEqual(hostView.state.hands[1],[]);
 assert.deepEqual(guestView.state.hands[0],[]);
 assert.equal('pendingDoubles' in hostView.state,false);
 assert.equal('pendingDoubles' in guestView.state,false);
 assert.equal(await call('/api/rooms/FFFFFF/view',{session:a.session},404).then(x=>x.error), 'الغرفة غير موجودة أو انتهت');
});
