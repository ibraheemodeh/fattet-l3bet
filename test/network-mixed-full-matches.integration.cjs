'use strict';
/*
 * Dedicated staging integration test. All twelve mixed human/bot combinations
 * must produce a real server-scored winner, not merely one successful round.
 * Run: node --test test/network-mixed-full-matches.integration.cjs
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createApp}=require('../server/multiplayer.cjs');
const games=['tarneeb','syrian','400','trix-complex'];

function move(s){
  switch(s.state.phase){
    case 'roundEnd':return {type:'next'};
    case 'bid':
      if(s.game==='tarneeb')return {type:'bid',value:s.state.bidder===null?7:null};
      if(s.seat===0)return {type:'bid',value:13};
      const pts=s.state.scores[s.seat];
      return {type:'bid',value:s.game==='400'?(pts>=50?5:pts>=40?4:pts>=30?3:2):2};
    case 'trump':return {type:'trump',value:'D'};
    case 'contract':return {type:'contract',value:s.state.remaining[0]};
    case 'double':return {type:'double',cards:[]};
    case 'play':
      assert.ok(s.legal.length>0);
      return {type:'card',value:s.legal[0]};
    case 'sequence':return s.legal.length?{type:'card',value:s.legal[0]}:{type:'pass'};
    default:throw Error('unexpected phase: '+s.state.phase);
  }
}
async function match(game,humans){
  const app=createApp();
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+app.server.address().port;
  async function post(url,request){
    const response=await fetch(base+url,{method:'POST',
      headers:{'content-type':'application/json'},body:JSON.stringify(request)});
    const result=await response.json();
    assert.equal(response.status,request._expectedStatus||200,
      url+' '+JSON.stringify(result));
    return result;
  }
  try{
    const first=await post('/api/rooms',{name:'human0',game,_expectedStatus:201});
    const route='/api/rooms/'+first.code+'/';
    const players=[first];
    for(let i=1;i<humans;i++)players.push(await post(route+'join',{name:'human'+i}));
    let s=await post(route+'start',{session:first.session,bots:true});
    assert.equal(s.seats.filter(x=>x.bot).length,4-humans);
    let moves=0;
    while(s.status==='playing'&&moves++<20000){
      const actor=s.state.phase==='roundEnd'?0:s.state.turn;
      assert.ok(actor<humans,'server failed to play on behalf of bot: '+game);
      const view=await post(route+'view',{session:players[actor].session});
      assert.equal(view.revision,s.revision);
      assert.deepEqual(view.state.hands.filter((h,i)=>i!==actor&&h.length>0),[]);
      assert.equal(Object.hasOwn(view.state,'pendingDoubles'),false);
      const action=move(view);
      s=await post(route+'action',{session:players[actor].session,
        revision:view.revision,...action});
      assert.equal(s.revision,view.revision+1);
    }
    assert.ok(moves<20000,'mixed full match stalled '+game+'/'+humans);
    assert.equal(s.status,'finished');
    assert.equal(s.state.phase,'over');
    assert.ok(s.state.history.length>=1);
    assert.ok(s.state.winners?.length>0);
    for(let i=0;i<humans;i++){
      const read=await post(route+'view',{session:players[i].session});
      assert.equal(read.revision,s.revision);
      assert.deepEqual(read.state.history,s.state.history);
      assert.deepEqual(read.state.scores,s.state.scores);
    }
    if(game==='trix-complex'){
      assert.equal(s.state.history.length,8);
      assert.equal(s.state.scores.reduce((sum,x)=>sum+x,0),0);
    }
    console.log('MIXED_MATCH_PASS '+JSON.stringify({
      game,humans,bots:4-humans,rounds:s.state.history.length,moves}));
  }finally{
    await new Promise(resolve=>app.server.close(resolve));
  }
}
test('all 12 multiplayer mixed human/bot configurations finish complete matches', {timeout:300000},async()=>{
  for(const humans of [1,2,3])
    for(const game of games)
      await match(game,humans);
});
