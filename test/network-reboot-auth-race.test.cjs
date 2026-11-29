'use strict';
/*
 * Actual HTTP continuity and race protection for the four-game room service:
 * secure file checkpoint, process restart, seat-token reconnection, no opponent
 * secrets, stale revision rejection under two simultaneous requests.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createApp}=require('../server/multiplayer.cjs');

async function listen(app){
  await new Promise((ok,bad)=>app.server.listen(0,'127.0.0.1',err=>err?bad(err):ok()));
  return 'http://127.0.0.1:'+app.server.address().port;
}
function post(base,route,data){
  return fetch(base+route,{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify(data)}).then(async r=>({status:r.status,body:await r.json()}));
}
async function ok(base,route,data,status=200){
  const result=await post(base,route,data);
  assert.equal(result.status,status,route+' '+JSON.stringify(result.body));
  return result.body;
}
test('network: four authenticated seats survive server reboot in middle of an auction; no token or card leaks',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fattet-network-'));
  const checkpoint=path.join(dir,'rooms-state.json');
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const original=createApp({savePath:checkpoint});
  const before=await listen(original);
  let code,players,state,revision;
  try{
    const host=await ok(before,'/api/rooms',{game:'tarneeb',name:'Owner'},201);
    code=host.code;
    const base='/api/rooms/'+code+'/';
    players=[host];
    for(const name of ['Seat1','Seat2','Seat3'])
      players.push(await ok(before,base+'join',{name}));
    const start=await ok(before,base+'start',{session:players[0].session,bots:false});
    const first=start.state.turn;
    assert.ok(first>=0&&first<=3);
    const a=await ok(before,base+'action',{
      session:players[first].session,revision:start.revision,type:'bid',value:7
    });
    revision=a.revision;
    state=a.state;
    assert.equal(a.status,'playing');
    assert.ok(fs.existsSync(checkpoint),'state checkpoint missing');
    if(process.platform!=='win32')
      assert.equal(fs.statSync(checkpoint).mode & 0o777,0o600,'saved tokens exposed to other OS users');
    const disk=fs.readFileSync(checkpoint,'utf8');
    assert.ok(players.every(p=>disk.includes(p.session)),'checkpoint did not save reconnect tokens');
    assert.ok(!disk.includes('password'),'checkpoint must not add passwords');
  }finally{
    await new Promise(resolve=>original.server.close(resolve));
  }
  const reboot=createApp({savePath:checkpoint});
  const after=await listen(reboot);
  try{
    const base='/api/rooms/'+code+'/';
    for(let seat=0;seat<4;seat++){
      const view=await ok(after,base+'view',{session:players[seat].session});
      assert.equal(view.seat,seat);
      assert.equal(view.revision,revision);
      assert.equal(view.state.phase,'bid');
      assert.equal(view.state.hands[seat].length,13);
      for(let other=0;other<4;other++)
        if(other!==seat)assert.deepEqual(view.state.hands[other],[]);
      assert.equal(Object.hasOwn(view.state,'pendingDoubles'),false);
      assert.ok(!JSON.stringify(view).includes(players[seat].session),
        'private session token leaked into a normal room snapshot');
    }
    await ok(after,base+'view',{session:'forged-player'},401);
    const now=await ok(after,base+'view',{session:players[state.turn].session});
    // Both requests carry the SAME revision; only one may win the race.
    const req={session:players[state.turn].session,revision:now.revision,
      type:'bid',value:null};
    const attempts=await Promise.all([
      post(after,base+'action',req),post(after,base+'action',req)
    ]);
    assert.deepEqual(attempts.map(x=>x.status).sort(),[200,409],
      'concurrent replay changed server auction more than once');
    const end=await ok(after,base+'view',{session:players[0].session});
    assert.equal(end.revision,revision+1);
    assert.equal(end.state.auction.length,2);
    assert.deepEqual(end.state.auction.map(x=>x.bid),[7,null]);
  }finally{
    await new Promise(resolve=>reboot.server.close(resolve));
  }
});

test('network: Syrian 41, 400 and Trix Complex persist all four human seats across a real server restart',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fattet-reboot-four-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  for(const game of ['syrian','400','trix-complex']){
    const checkpoint=path.join(dir,game+'.json');
    const original=createApp({savePath:checkpoint});
    const before=await listen(original);
    let code,players,revision,fingerprint;
    try{
      const host=await ok(before,'/api/rooms',{game,name:game+' host'},201);
      code=host.code;
      const route='/api/rooms/'+code+'/';
      players=[host];
      for(let i=1;i<4;i++)players.push(await ok(before,route+'join',{name:'Seat'+i}));
      let started=await ok(before,route+'start',{session:host.session,bots:false});
      // Persist a meaningful authorized change, not an untouched new room.
      const current=started.state.turn;
      let step;
      if(game==='trix-complex')
        step={type:'contract',value:started.state.remaining[0]};
      else step={type:'bid',value:13};
      const applied=await ok(before,route+'action',{
        session:players[current].session,revision:started.revision,...step
      });
      revision=applied.revision;
      fingerprint={
        phase:applied.state.phase,
        history:applied.state.history,
        turn:applied.state.turn,
        handCounts:applied.state.handCounts
      };
      assert.ok(fs.existsSync(checkpoint));
    }finally{await new Promise(resolve=>original.server.close(resolve))}
    const reboot=createApp({savePath:checkpoint});
    const after=await listen(reboot);
    try{
      const route='/api/rooms/'+code+'/';
      for(let seat=0;seat<4;seat++){
        const state=await ok(after,route+'view',{session:players[seat].session});
        assert.equal(state.seat,seat);
        assert.equal(state.revision,revision);
        assert.equal(state.state.phase,fingerprint.phase);
        assert.equal(state.state.turn,fingerprint.turn);
        assert.deepEqual(state.state.history,fingerprint.history);
        assert.deepEqual(state.state.handCounts,fingerprint.handCounts);
        assert.equal(state.state.hands[seat].length,13);
        for(let p=0;p<4;p++)if(p!==seat)assert.deepEqual(state.state.hands[p],[]);
        assert.equal(Object.hasOwn(state.state,'pendingDoubles'),false);
        const serialized=JSON.stringify(state);
        for(const player of players)assert.equal(serialized.includes(player.session),false);
      }
      await ok(after,route+'view',{session:'forged-seat'},401);
    }finally{await new Promise(resolve=>reboot.server.close(resolve))}
  }
});
