'use strict';
/*
 * EXPENSIVE real-HTTP 4-human full-match regression.
 * Not included in the standard 700+ unit-test glob. Run separately:
 *   node --test test/network-four-full-matches.integration.cjs
 *
 * Every move uses the public HTTP API and the authenticated current seat;
 * only production engines execute the rules, dealing and scoring.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createApp}=require('../server/multiplayer.cjs');

const games=['tarneeb','syrian','400','trix-complex'];

function choose(s){
  switch(s.state.phase){
    case 'roundEnd':return {type:'next'};
    case 'bid':
      if(s.game==='tarneeb')return {type:'bid',value:s.state.bidder===null?7:null};
      // Seat 0 bids high to prevent redeals; all others obey the
      // increasing minimum of 400 at score 30, 40 and 50.
      if(s.state.turn===0)return {type:'bid',value:13};
      const score=s.state.scores[s.seat];
      const minimum=s.game==='400'?(score>=50?5:score>=40?4:score>=30?3:2):2;
      return {type:'bid',value:minimum};
    case 'trump':return {type:'trump',value:'S'};
    case 'contract':return {type:'contract',value:s.state.remaining[0]};
    case 'double':return {type:'double',cards:[]};
    case 'play':
      assert.ok(s.legal.length>0,'legal trick action missing');
      return {type:'card',value:s.legal[0]};
    case 'sequence':
      return s.legal.length?{type:'card',value:s.legal[0]}:{type:'pass'};
    default:throw Error('unhandled phase '+s.state.phase);
  }
}
async function roomGame(game){
  const serverApp=createApp();
  await new Promise(ok=>serverApp.server.listen(0,'127.0.0.1',ok));
  const base='http://127.0.0.1:'+serverApp.server.address().port;
  async function post(route,input,status=200){
    const res=await fetch(base+route,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)});
    const data=await res.json();
    assert.equal(res.status,status,route+' '+JSON.stringify(data));
    return data;
  }
  try {
    let host=await post('/api/rooms',{name:'host',game},201);
    const r='/api/rooms/'+host.code+'/';
    let players=[host];
    for(let i=1;i<4;i++)players.push(await post(r+'join',{name:'human-'+i}));
    let s=await post(r+'start',{session:host.session,bots:false});
    assert.deepEqual(s.seats.map(x=>x.bot),[false,false,false,false]);
    let actions=0,rounds=0,maxRounds=200,limit=35000;
    while(s.status==='playing'&&actions++<limit){
      const turn=s.state.turn;
      const seat=s.state.phase==='roundEnd'?0:turn;
      const me=await post(r+'view',{session:players[seat].session});
      assert.equal(me.revision,s.revision);
      if(s.state.phase!=='roundEnd')assert.equal(me.seat,turn);
      const move=choose(me);
      s=await post(r+'action',{session:players[seat].session,revision:me.revision,...move});
      assert.equal(s.revision,me.revision+1);
      assert.equal(Object.hasOwn(s.state,'pendingDoubles'),false);
      for(let p=0;p<4;p++)if(p!==seat)assert.deepEqual(s.state.hands[p],[]);
      if(s.state.history.length>rounds){
        rounds=s.state.history.length;
        assert.ok(rounds<=maxRounds,game+' did not reach win threshold');
        if(rounds%25===0)console.log('MATCH_PROGRESS '+game+' rounds='+rounds+' actions='+actions);
      }
    }
    assert.ok(actions<limit,'API move safety limit reached for '+game);
    assert.equal(s.status,'finished','match not completed '+game);
    assert.equal(s.state.phase,'over');
    assert.ok(s.state.history.length>=1);
    assert.ok(Array.isArray(s.state.winners));
    // Trix sequence awards the final +50 place when three players have
    // emptied their hands; the fourth need not physically discard leftovers.
    if(game==='trix-complex'){
      assert.equal(s.state.history.at(-1).contract,'sequence');
      assert.equal(s.state.finished.length,4);
      assert.equal(s.state.handCounts.filter(n=>n===0).length,3);
      assert.ok(s.state.handCounts.filter(n=>n>0).length===1);
      assert.ok(s.state.handCounts.reduce((a,n)=>a+n,0)<=13);
    } else assert.deepEqual(s.state.handCounts,[0,0,0,0]);
    for(const player of players){
      const reconnect=await post(r+'view',{session:player.session});
      assert.equal(reconnect.status,'finished');
      assert.equal(reconnect.revision,s.revision);
      assert.deepEqual(reconnect.state.history,s.state.history);
      assert.deepEqual(reconnect.state.scores,s.state.scores);
      for(let p=0;p<4;p++)if(p!==reconnect.seat)assert.deepEqual(reconnect.state.hands[p],[]);
    }
    if(game==='trix-complex'){
      assert.equal(s.state.history.length,8);
      assert.equal(s.state.scores.reduce((a,n)=>a+n,0),0);
    }
    return {game,rounds,actions,winners:s.state.winners,revision:s.revision};
  } finally {
    await new Promise(ok=>serverApp.server.close(ok));
  }
}

test('full online 4-human matches: four real remote-seat games from first deal to winner', {timeout:300000}, async()=>{
  for(const game of games){
    const result=await roomGame(game);
    console.log('MATCH_PASS '+JSON.stringify(result));
  }
});
