'use strict';
/** Real HTTP production protection regression suite. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createApp}=require('../server/multiplayer.cjs');
async function fixture(t,abuseLimits={create:3,join:2,unauthorized:2}){
 const app=createApp({abuseLimits});
 await new Promise((resolve,reject)=>app.server.listen(0,'127.0.0.1',err=>err?reject(err):resolve()));
 t.after(()=>new Promise(resolve=>app.server.close(resolve)));
 const origin='http://127.0.0.1:'+app.server.address().port;
 const call=async(route,data,extra={})=>{
  const resp=await fetch(origin+route,{method:'POST',headers:{
   'content-type':'application/json',...(extra.headers||{})
  },body:JSON.stringify(data)});
  return {status:resp.status,headers:resp.headers,data:await resp.json()};
 };
 return {app,origin,call};
}
test('network security: create rate ceiling ignores spoofed X-Forwarded-For',async t=>{
 const {call}=await fixture(t);
 for(let i=0;i<3;i++){
  const r=await call('/api/rooms',{game:'tarneeb',name:'Human'+i},
    {headers:{'x-forwarded-for':'203.0.113.'+(10+i)}});
  assert.equal(r.status,201,JSON.stringify(r.data));
 }
 const blocked=await call('/api/rooms',{game:'400',name:'Flood'},
  {headers:{'x-forwarded-for':'198.51.100.97'}});
 assert.equal(blocked.status,429);
 assert.equal(blocked.headers.get('retry-after'),'60');
});
test('network security: join attempts throttle without evicting room seats',async t=>{
 const {call}=await fixture(t);
 const a=await call('/api/rooms',{game:'trix-complex',name:'Host'});
 assert.equal(a.status,201);
 const route='/api/rooms/'+a.data.code+'/join';
 for(const name of ['Guest1','Guest2'])assert.equal((await call(route,{name})).status,200);
 assert.equal((await call(route,{name:'Third'})).status,429);
 const view=await call('/api/rooms/'+a.data.code+'/view',{session:a.data.session});
 assert.equal(view.status,200);
 assert.equal(view.data.seats.filter(Boolean).length,3);
});
test('network security: forged tokens disclose no seats or private state',async t=>{
 const {call}=await fixture(t,{create:8,join:8,unauthorized:8});
 for(const game of ['tarneeb','syrian','400','trix-complex']){
  const host=await call('/api/rooms',{game,name:'Host'});
  assert.equal(host.status,201);
  const base='/api/rooms/'+host.data.code+'/';
  const guest=await call(base+'join',{name:'Guest'});
  assert.equal(guest.status,200);
  const unauth=await call(base+'view',{session:'fake-'+game});
  assert.equal(unauth.status,401);
  assert.equal(unauth.data.state,undefined);
  const view=await call(base+'view',{session:guest.data.session});
  assert.equal(view.status,200);
  assert.ok(!JSON.stringify(view.data).includes(guest.data.session));
  assert.equal(view.data.seat,1);
  assert.equal(view.data.state,null);
 }
});
test('network security: rejects cross-site Origin and forms, accepts same origin JSON',async t=>{
 const {origin,call}=await fixture(t);
 const foreign=await call('/api/rooms',{game:'tarneeb',name:'Foreigner'},
   {headers:{origin:'https://attacker.example'}});
 assert.equal(foreign.status,403);
 const sameOrigin=await call('/api/rooms',{game:'tarneeb',name:'Valid'},
   {headers:{origin}});
 assert.equal(sameOrigin.status,201);
 const form=await fetch(origin+'/api/rooms',{method:'POST',headers:{
  'content-type':'application/x-www-form-urlencoded'
 },body:'game=tarneeb&name=Bad'});
 assert.equal(form.status,415);
 const del=await fetch(origin+'/api/rooms',{method:'DELETE'});
 assert.equal(del.status,404);
});
test('network security: wrong-seat and stale revision leave game unchanged',async t=>{
 const {call}=await fixture(t,{create:5,join:8,unauthorized:8});
 const created=await call('/api/rooms',{game:'tarneeb',name:'host'});
 assert.equal(created.status,201);
 const base='/api/rooms/'+created.data.code+'/';
 const players=[created.data];
 for(let i=1;i<4;i++){
  const next=await call(base+'join',{name:'human'+i});
  assert.equal(next.status,200);players.push(next.data);
 }
 const started=await call(base+'start',{session:players[0].session,bots:false});
 assert.equal(started.status,200);
 const state=started.data,seat=state.state.turn;
 const prior=await call(base+'view',{session:players[seat].session});
 assert.equal(prior.status,200);
 assert.equal((await call(base+'action',{
  session:players[(seat+1)%4].session,revision:state.revision,type:'bid',value:7
 })).status,403);
 assert.equal((await call(base+'action',{
  session:players[seat].session,revision:state.revision,type:'card',value:'S14'
 })).status,409);
 const unchanged=await call(base+'view',{session:players[seat].session});
 assert.equal(unchanged.status,200);
 assert.equal(unchanged.data.revision,state.revision);
 assert.deepEqual(unchanged.data.state,prior.data.state);
 assert.equal((await call(base+'action',{
  session:players[seat].session,revision:state.revision,type:'bid',value:7
 })).status,200);
 assert.equal((await call(base+'action',{
  session:players[seat].session,revision:state.revision,type:'bid',value:8
 })).status,409);
 const after=await call(base+'view',{session:players[seat].session});
 assert.equal(after.data.revision,state.revision+1);
});
