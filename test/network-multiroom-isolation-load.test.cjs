'use strict';
/*
 * Staging load/isolation (not a public Internet load benchmark):
 * 16 simultaneous independent rooms, 64 real authenticated HTTP seats,
 * one real authorized action in each room, private hands, token isolation.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createApp}=require('../server/multiplayer.cjs');

test('network: sixteen simultaneous rooms and 64 HTTP seats remain isolated under parallel requests',{timeout:30000},async t=>{
 const app=createApp();
 await new Promise((resolve,reject)=>app.server.listen(0,'127.0.0.1',e=>e?reject(e):resolve()));
 t.after(()=>new Promise(resolve=>app.server.close(resolve)));
 const base='http://127.0.0.1:'+app.server.address().port;
 async function post(url,input){
  const response=await fetch(base+url,{
   method:'POST',headers:{'content-type':'application/json'},
   body:JSON.stringify(input)
  });
  return {status:response.status,body:await response.json()};
 }
 const games=['tarneeb','syrian','400','trix-complex'];
 const todo=Array.from({length:16},(_,i)=>({
  game:games[i%4],i
 }));
 const created=await Promise.all(todo.map(async row=>{
  const r=await post('/api/rooms',{name:'Host-'+row.i,game:row.game});
  assert.equal(r.status,201,JSON.stringify(r.body));
  return {...row,code:r.body.code,players:[r.body]};
 }));
 assert.equal(new Set(created.map(x=>x.code)).size,16,'room ID collision');
 for(const row of created){
  const guests=await Promise.all([1,2,3].map(i=>
   post('/api/rooms/'+row.code+'/join',{name:'Player-'+i+'-room-'+row.i})));
  for(const g of guests)assert.equal(g.status,200,JSON.stringify(g.body));
  row.players.push(...guests.map(g=>g.body));
  assert.deepEqual(row.players.map(x=>x.seat).sort(),[0,1,2,3],
   'concurrent joins occupied same seat');
 }
 const sessions=created.flatMap(x=>x.players.map(p=>p.session));
 assert.equal(new Set(sessions).size,64,'two players received same session token');
 const starts=await Promise.all(created.map(x=>
  post('/api/rooms/'+x.code+'/start',{session:x.players[0].session,bots:false})));
 for(let i=0;i<starts.length;i++){
  const s=starts[i];assert.equal(s.status,200,JSON.stringify(s.body));
  assert.equal(s.body.status,'playing');
  assert.deepEqual(s.body.seats.map(v=>v.bot),[false,false,false,false]);
  assert.deepEqual(s.body.state.handCounts,[13,13,13,13]);
  created[i].startRevision=s.body.revision;
  created[i].first=s.body.state.turn;
 }
 const snapshots=await Promise.all(created.flatMap(row=>
  row.players.map(p=>post('/api/rooms/'+row.code+'/view',{session:p.session}))));
 assert.equal(snapshots.length,64);
 for(let i=0;i<snapshots.length;i++){
  const response=snapshots[i];
  const room=created[Math.floor(i/4)],seat=room.players[i%4].seat;
  assert.equal(response.status,200);
  assert.equal(response.body.seat,seat);
  assert.equal(response.body.revision,room.startRevision);
  assert.equal(response.body.state.hands[seat].length,13);
  for(let other=0;other<4;other++)if(other!==seat)
   assert.deepEqual(response.body.state.hands[other],[]);
  assert.equal(Object.hasOwn(response.body.state,'pendingDoubles'),false);
  for(const token of sessions)assert.equal(JSON.stringify(response.body).includes(token),false,
    'room response accidentally leaked another seat token');
 }
 const moves=await Promise.all(created.map(room=>{
  const action=room.game==='trix-complex'?
   {type:'contract',value:'complex'}:
   {type:'bid',value:room.game==='tarneeb'?7:13};
  return post('/api/rooms/'+room.code+'/action',{
   session:room.players.find(p=>p.seat===room.first).session,revision:room.startRevision,...action
  });
 }));
 assert.equal(moves.filter(x=>x.status===200).length,16,
  'parallel room actions interfered with one another');
 const verified=await Promise.all(created.map(room=>
  post('/api/rooms/'+room.code+'/view',{session:room.players[0].session})));
 for(let i=0;i<created.length;i++){
  assert.equal(verified[i].status,200);
  assert.equal(verified[i].body.revision,created[i].startRevision+1);
 }
 const stolen=await Promise.all(created.map((row,i)=>{
  const alien=created[(i+1)%created.length].players[0].session;
  return post('/api/rooms/'+row.code+'/view',{session:alien});
 }));
 assert.deepEqual(stolen.map(x=>x.status),Array(16).fill(401));
 console.log('LOAD_ISOLATION_PASS '+JSON.stringify({
  games:4,rooms:16,realHttpSeatTokens:64,validSnapshots:64,
  parallelAcceptedMoves:16,unauthorizedCrossRoomProbes:16
 }));
});
