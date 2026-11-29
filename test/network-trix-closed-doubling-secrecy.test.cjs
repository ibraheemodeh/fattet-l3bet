'use strict';
/*
 * Actual four-human network check of Trix Complex hidden doubles:
 * - all real H13/Q ownership decisions made by their authenticated seat
 * - no other client learns choices before fourth decision
 * - recover private draft after server process restart
 * - fourth decision reveals exact owners on a common scoreboard
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createApp}=require('../server/multiplayer.cjs');

async function launch(pathName){
 const app=createApp({savePath:pathName});
 await new Promise((ok,bad)=>app.server.listen(0,'127.0.0.1',e=>e?bad(e):ok()));
 const base='http://127.0.0.1:'+app.server.address().port;
 async function post(url,body,expected=200){
  const response=await fetch(base+url,{
   method:'POST',headers:{'content-type':'application/json'},
   body:JSON.stringify(body)
  });
  const data=await response.json();
  assert.equal(response.status,expected,url+': '+JSON.stringify(data));
  return data;
 }
 return{app,post,close:()=>new Promise(ok=>app.server.close(ok))};
}

test('Trix Complex network: four human hidden H13/queen doubles persist a server reboot, reveal only after all decisions',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fattet-hidden-doubles-'));
 const file=path.join(dir,'saved-rooms.json');
 let host=await launch(file);
 try{
  const create=await host.post('/api/rooms',{game:'trix-complex',name:'Player-0'},201);
  const route='/api/rooms/'+create.code+'/';
  const players=[create];
  for(let i=1;i<4;i++)players.push(await host.post(route+'join',{name:'Player-'+i}));
  let s=await host.post(route+'start',{session:players[0].session,bots:false});
  assert.equal(s.state.phase,'contract');
  assert.equal(s.state.closedDoubling,true);
  const king=s.state.turn;
  const opening=await host.post(route+'view',{session:players[king].session});
  s=await host.post(route+'action',{
   session:players[king].session,revision:opening.revision,type:'contract',value:'complex'
  });
  assert.equal(s.state.phase,'double');
  const expected={};
  for(let n=0;n<4;n++){
   const p=s.state.turn,personal=await host.post(route+'view',{session:players[p].session});
   assert.equal(personal.seat,p);
   assert.ok(personal.state.hands[p].length===13);
   const chosen=personal.eligible;
   for(const id of chosen){
    assert.ok(id==='H13'||/^[SHDC]12$/.test(id));
    expected[id]=p;
   }
   const before=personal.revision;
   s=await host.post(route+'action',{
    session:players[p].session,revision:before,type:'double',cards:chosen
   });
   assert.equal(s.revision,before+1);
   if(n===1){
    // Restart after two confidential decisions: recover room from disk.
    await host.close();
    host=await launch(file);
    const resumed=await host.post(route+'view',{session:players[p].session});
    assert.equal(resumed.revision,s.revision);
    assert.equal(resumed.state.phase,'double');
   }
   for(let i=0;i<4;i++){
    const view=await host.post(route+'view',{session:players[i].session});
    assert.equal(Object.hasOwn(view.state,'pendingDoubles'),false);
    assert.equal(view.state.hands[i].length,13);
    for(let other=0;other<4;other++)if(other!==i)
     assert.deepEqual(view.state.hands[other],[]);
    if(n<3){
     assert.deepEqual(view.state.doubles,{},'private selection revealed before final seat');
     assert.equal(view.state.phase,'double');
    }else{
     assert.equal(view.state.phase,'play');
     assert.deepEqual(view.state.doubles,expected);
    }
   }
  }
  assert.equal(Object.keys(expected).length,5,'all four queens and H13 should be doubled');
  assert.ok(Object.hasOwn(expected,'H13'));
  assert.equal(s.state.doubledTurns,4);
  assert.deepEqual(s.state.pendingDoubles,undefined,'secret draft must never reach client');
  const receiver=await host.post(route+'view',{session:players[s.state.turn].session});
  assert.equal(receiver.state.phase,'play');
  assert.deepEqual(receiver.state.doubles,expected);
 }finally{
  await host.close();
  fs.rmSync(dir,{recursive:true,force:true});
 }
});
