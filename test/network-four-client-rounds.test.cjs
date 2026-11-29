'use strict';
/*
 * Real four-client HTTP integration tests. No game-state shortcuts, no mocking
 * room actions, and no direct engine mutations. Every click is an authenticated
 * HTTP action from the active human seat; bot seats remain server-authoritative.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createApp}=require('../server/multiplayer.cjs');

async function setup(t,options={}){
  const app=createApp(options);
  await new Promise((resolve,reject)=>app.server.listen(0,'127.0.0.1',err=>err?reject(err):resolve()));
  t.after(()=>new Promise(resolve=>app.server.close(resolve)));
  const base='http://127.0.0.1:'+app.server.address().port;
  async function post(route,body,status=200){
    const response=await fetch(base+route,{
      method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)
    });
    const data=await response.json();
    assert.equal(response.status,status,route+' '+JSON.stringify(data));
    return data;
  }
  return {post,app,base};
}
const route=(code,method)=>'/api/rooms/'+code+'/'+method;
const supported=['tarneeb','syrian','400','trix-complex'];

function move(snapshot){
  const s=snapshot.state;
  assert.equal(s.turn,snapshot.seat,'only the current human may choose a move');
  switch(s.phase){
    case 'bid':
      if(snapshot.game==='tarneeb')
        return {type:'bid',value:s.bidder===null?7:null};
      // Ensure a real round starts even when an AI bids first: always
      // force one 13-bid if no earlier player has made that bid.
      return {type:'bid',value:s.turn===0?13:2};
    case 'trump':return {type:'trump',value:'H'};
    case 'contract':return {type:'contract',value:s.remaining[0]};
    case 'double':return {type:'double',cards:[]};
    case 'play':assert.ok(snapshot.legal.length,'no trick card');return {type:'card',value:snapshot.legal[0]};
    case 'sequence':return snapshot.legal.length?
      {type:'card',value:snapshot.legal[0]}:{type:'pass'};
    default:throw Error('unexpected phase '+s.phase);
  }
}
function noLeak(s,seat,room){
  assert.equal(s.state.hands.length,4);
  assert.equal(s.state.hands[seat].length,s.state.handCounts[seat]);
  for(let other=0;other<4;other++)
    if(other!==seat)assert.deepEqual(s.state.hands[other],[],
      'private cards leaked from seat '+other+' to '+seat+' in '+room);
  assert.equal(Object.hasOwn(s.state,'pendingDoubles'),false,
    'closed doubling draft leaked');
  assert.equal(Object.hasOwn(s,'session'),false,'session token in view');
}
async function createRoom(post,game,humans){
  const host=await post('/api/rooms',{game,name:'Human 0'},201);
  const players=[host];
  for(let i=1;i<humans;i++)
    players.push(await post(route(host.code,'join'),{name:'Human '+i}));
  const started=await post(route(host.code,'start'),{
    session:host.session,bots:humans<4
  });
  return {players,started,code:host.code};
}
async function step(post,room,actor,s){
  const a=move(s);
  const result=await post(route(room,'action'),{
    session:actor.session,revision:s.revision,...a
  });
  assert.equal(result.revision,s.revision+1,'one revision per action');
  noLeak(result,result.seat,room);
  return result;
}

test('network: all four games complete 13-trick round with four separately authenticated human HTTP clients',async t=>{
  const {post}=await setup(t);
  for(const game of supported){
    const {players,started,code}=await createRoom(post,game,4);
    assert.deepEqual(started.seats.map(s=>s.bot),[false,false,false,false]);
    let s=started,steps=0,seen=new Set();
    while(s.status==='playing' && s.state.phase!=='roundEnd' && !s.state.history.length && steps++<250){
      const turn=s.state.turn;
      seen.add(turn);
      const actor=players[turn];
      const personal=await post(route(code,'view'),{session:actor.session});
      assert.equal(personal.seat,turn);
      assert.equal(personal.revision,s.revision);
      noLeak(personal,turn,code);
      s=await step(post,code,actor,personal);
    }
    assert.ok(steps<250,'stalled with four humans: '+game);
    assert.equal(s.state.history.length,1,'scored history missing: '+game);
    assert.deepEqual(s.state.handCounts,[0,0,0,0],'all hands should finish: '+game);
    assert.deepEqual([...seen].sort(),[0,1,2,3],'not every seat took a turn: '+game);
    if(game==='trix-complex')assert.equal(s.state.history[0].contract,'complex');
    else assert.equal(s.state.history[0].tricks.reduce((sum,n)=>sum+n,0),13);
    assert.ok(['roundEnd','over'].includes(s.state.phase),'round did not end: '+game);
    if(s.state.phase==='roundEnd'){
      // A connected guest may not skip everyone else's round scoreboard.
      const guest=await post(route(code,'action'),{
        session:players[1].session,revision:s.revision,type:'next'
      },403);
      assert.match(guest.error,/صاحب الغرفة/);
      const before=await post(route(code,'view'),{session:players[0].session});
      assert.equal(before.revision,s.revision);
      assert.equal(before.state.phase,'roundEnd');
    }
    for(const actor of players){
      const reconnect=await post(route(code,'view'),{session:actor.session});
      noLeak(reconnect,reconnect.seat,code);
      assert.equal(reconnect.revision,s.revision,'reconnect lost current state');
      assert.equal(reconnect.state.history.length,1,'reconnect lost scored round');
    }
  }
});
test('network: all four games support two and three human players mixed with server bots',async t=>{
  const {post}=await setup(t);
  for(const game of supported)for(const humans of [2,3]){
    const {players,started,code}=await createRoom(post,game,humans);
    assert.equal(started.seats.filter(v=>v.bot).length,4-humans);
    let s=started,n=0;
    while(s.status==='playing'&&s.state.phase!=='roundEnd'&&!s.state.history.length&&n++<300){
      const current=s.state.turn;
      assert.ok(current<humans,'server has not advanced a bot turn: '+game);
      const personal=await post(route(code,'view'),{session:players[current].session});
      noLeak(personal,current,code);
      s=await step(post,code,players[current],personal);
    }
    assert.ok(n<300,'mixed human/bot round stalled: '+game+' x '+humans);
    assert.equal(s.state.history.length,1,'mixed mode not scored: '+game+' x '+humans);
    assert.deepEqual(s.state.handCounts,[0,0,0,0]);
  }
});
test('network: bad cards and out-of-turn actions are rejected without altering state or revision',async t=>{
  const {post}=await setup(t);
  for(const game of supported){
    const {players,started,code}=await createRoom(post,game,4);
    let s=started,n=0;
    while(s.state.phase!=='play' && s.state.phase!=='sequence' && n++<12){
      const current=s.state.turn;
      s=await step(post,code,players[current],await post(route(code,'view'),{session:players[current].session}));
    }
    assert.ok(n<12,'never entered play phase: '+game);
    const current=s.state.turn,actor=players[current];
    const stale=await post(route(code,'view'),{session:actor.session});
    await post(route(code,'action'),{
      session:actor.session,revision:s.revision,type:'card',value:'NOT_A_CARD'
    },422);
    const unchanged=await post(route(code,'view'),{session:actor.session});
    assert.deepEqual(unchanged.state,stale.state,'illegal card mutated game state');
    assert.equal(unchanged.revision,stale.revision,'illegal card mutated revision');
    await post(route(code,'action'),{
      session:players[(current+1)%4].session,revision:s.revision,
      type:'card',value:stale.legal[0]
    },403);
    assert.equal((await post(route(code,'view'),{session:actor.session})).revision,s.revision);
    await step(post,code,actor,stale);
    await post(route(code,'action'),{
      session:actor.session,revision:stale.revision,type:'card',value:stale.legal[0]
    },409);
  }
});
