'use strict';
/*
 * Native Node HTTP security acceptance. No mocked route handlers or engine.
 * Protects games 01–04 without throttling authenticated legitimate play.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createApp}=require('../server/multiplayer.cjs');

async function server(t,settings={}){
 const app=createApp(settings);
 await new Promise((yes,no)=>app.server.listen(0,'127.0.0.1',err=>err?no(err):yes()));
 t.after(()=>new Promise(resolve=>app.server.close(resolve)));
 const base='http://127.0.0.1:'+app.server.address().port;
 async function post(route,payload,opts={}){
  const headers={'content-type':'application/json',...(opts.headers||{})};
  const response=await fetch(base+route,{method:'POST',headers,
    body:opts.body!==undefined?opts.body:JSON.stringify(payload)});
  const data=await response.json();
  return {status:response.status,data,headers:response.headers};
 }
 return {base,post};
}
const path=(code,sub)=>'/api/rooms/'+code+'/'+sub;

test('security: disallow cross-origin POST, wrong media type and oversized JSON, without changing any room',async t=>{
 const {post,base}=await server(t);
 const rogue=await post('/api/rooms',{game:'tarneeb',name:'Bad'},{
   headers:{origin:'https://attacker.example'}});
 assert.equal(rogue.status,403);
 assert.match(rogue.data.error,/مصدر الطلب/);
 const malformed=await post('/api/rooms',{game:'tarneeb',name:'Bad'},{
   headers:{'content-type':'text/plain'}});
 assert.equal(malformed.status,415);
 const oversized=await post('/api/rooms',null,{body:JSON.stringify({
   game:'tarneeb',name:'oversized',padding:'z'.repeat(6000)
 })});
 assert.equal(oversized.status,413,'oversize must respond, not reset connection');
 const normal=await post('/api/rooms',{game:'tarneeb',name:'Normal'},{
   headers:{origin:base}});
 assert.equal(normal.status,201,JSON.stringify(normal.data));
 assert.equal(normal.data.seat,0);
 assert.match(normal.data.session,/^[a-f0-9]{48}$/);
});

test('security: bound open-room creations and joins per physical IP; ignore spoofed X-Forwarded-For',async t=>{
 const {post}=await server(t,{abuseLimits:{create:3,join:2,unauthorized:2}});
 const rooms=[];
 for(let i=0;i<3;i++){
  const a=await post('/api/rooms',{game:'400',name:'Host '+i});
  assert.equal(a.status,201,JSON.stringify(a.data));rooms.push(a.data);
 }
 const denied=await post('/api/rooms',{game:'400',name:'Fourth'},{
   headers:{'x-forwarded-for':'203.0.113.7'}});
 assert.equal(denied.status,429);
 assert.equal(denied.headers.get('retry-after'),'60');
 const a=rooms[0];
 const guest1=await post(path(a.code,'join'),{name:'Guest A'});
 const guest2=await post(path(a.code,'join'),{name:'Guest B'});
 assert.equal(guest1.status,200);assert.equal(guest2.status,200);
 const guest3=await post(path(a.code,'join'),{name:'Guest C'},{
   headers:{'x-forwarded-for':'198.51.100.67'}});
 assert.equal(guest3.status,429);
 assert.equal(guest3.headers.get('retry-after'),'60');
 const first=(await post(path(a.code,'view'),{session:'invalid-1'}));
 const second=(await post(path(a.code,'view'),{session:'invalid-2'}));
 const third=(await post(path(a.code,'view'),{session:'invalid-3'},{
   headers:{'x-forwarded-for':'192.0.2.99'}}));
 assert.equal(first.status,401);assert.equal(second.status,401);
 assert.equal(third.status,429);
 // Abuse throttles must never suppress authorized turns and game recovery.
 const valid=await post(path(a.code,'view'),{session:a.session});
 assert.equal(valid.status,200);
 assert.equal(valid.data.seat,0);
 assert.deepEqual(valid.data.seats.map(x=>x?.name||null),['Host 0','Guest A','Guest B',null]);
 const start=await post(path(a.code,'start'),{session:a.session,bots:true});
 assert.equal(start.status,200);
 assert.equal(start.data.status,'playing');
});

test('security: concurrent same-revision moves are serialized once in all four game engines',async t=>{
 const {post}=await server(t);
 const games=['tarneeb','syrian','400','trix-complex'];
 for(const game of games){
  const first=await post('/api/rooms',{game,name:game+'-host'});
  assert.equal(first.status,201);
  const code=first.data.code,players=[first.data];
  for(let i=1;i<4;i++){
   const response=await post(path(code,'join'),{name:game+'-seat-'+i});
   assert.equal(response.status,200);
   players.push(response.data);
  }
  const began=await post(path(code,'start'),{session:players[0].session,bots:false});
  assert.equal(began.status,200);
  const start=began.data,active=start.state.turn;
  const move=game==='trix-complex'?
    {type:'contract',value:start.state.remaining[0]}:
    {type:'bid',value:game==='tarneeb'?7:13};
  const packet={session:players[active].session,revision:start.revision,...move};
  // Deliberately unleash 20 requests with the exact same state revision.
  const attempts=await Promise.all(
   Array.from({length:20},(_,i)=>post(path(code,'action'),packet,
    {headers:{'x-forwarded-for':i+'.invalid'}})));
  assert.equal(attempts.filter(x=>x.status===200).length,1,game+' double commit');
  assert.equal(attempts.filter(x=>x.status===409).length,19,game+' replay rejection');
  for(let seat=0;seat<4;seat++){
   const view=await post(path(code,'view'),{session:players[seat].session});
   assert.equal(view.status,200);
   assert.equal(view.data.revision,start.revision+1);
   for(let other=0;other<4;other++)if(other!==seat)
    assert.deepEqual(view.data.state.hands[other],[],game+' leaked hand');
   assert.equal(Object.hasOwn(view.data.state,'pendingDoubles'),false);
  }
 }
});
