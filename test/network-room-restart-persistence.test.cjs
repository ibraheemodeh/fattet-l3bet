'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const os=require('node:os'),fs=require('node:fs'),path=require('node:path');
const {createApp}=require('../server/multiplayer.cjs');
async function serving(app){
 await new Promise(ok=>app.server.listen(0,'127.0.0.1',ok));
 const base='http://127.0.0.1:'+app.server.address().port;
 const request=async(p,x,expect=200)=>{
  const response=await fetch(base+p,{method:'POST',
   headers:{'content-type':'application/json'},body:JSON.stringify(x)});
  const v=await response.json();
  assert.equal(response.status,expect,JSON.stringify(v));
  return v;
 };
 return {request,stop:()=>new Promise(ok=>app.server.close(ok))};
}
test('room persistence: human seat tokens, cards and revision survive server process recreation',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fattet-network-checkpoint-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const file=path.join(dir,'rooms.json');
 const app=createApp({savePath:file});
 const one=await serving(app);
 const a=await one.request('/api/rooms',{game:'trix-complex',name:'A'},201);
 const b=await one.request('/api/rooms/'+a.code+'/join',{name:'B'});
 const started=await one.request('/api/rooms/'+a.code+'/start',{session:a.session,bots:true});
 assert.equal(started.status,'playing');
 assert.ok(started.revision>b.revision);
 const before=await one.request('/api/rooms/'+a.code+'/view',{session:a.session});
 const other=await one.request('/api/rooms/'+a.code+'/view',{session:b.session});
 assert.deepEqual(other.state.hands[0],[]);
 assert.deepEqual(before.state.hands[1],[]);
 assert.ok(fs.existsSync(file));
 if(process.platform!=='win32')assert.equal(fs.statSync(file).mode&0o777,0o600);
 await one.stop();
 const restored=await serving(createApp({savePath:file}));
 try {
  const a2=await restored.request('/api/rooms/'+a.code+'/view',{session:a.session});
  const b2=await restored.request('/api/rooms/'+a.code+'/view',{session:b.session});
  assert.equal(a2.revision,before.revision);
  assert.equal(b2.revision,other.revision);
  assert.deepEqual(a2.state,before.state);
  assert.deepEqual(b2.state,other.state);
  assert.deepEqual(b2.state.hands[0],[]);
  assert.deepEqual(a2.state.hands[1],[]);
  await restored.request('/api/rooms/'+a.code+'/view',{session:'fake'},401);
  const seat=a2.state.turn;
  const current=seat===0?a2:seat===1?b2:null;
  if(current){
    const s=current.state;
    const move=s.phase==='contract'?{type:'contract',value:s.remaining[0]}:
      s.phase==='double'?{type:'double',cards:[]}:
      s.phase==='play'||s.phase==='sequence'?{type:'card',value:current.legal[0]}:
      s.phase==='roundEnd'?{type:'next'}:null;
    if(move){
      const token=seat===0?a.session:b.session;
      const updated=await restored.request('/api/rooms/'+a.code+'/action',
        {session:token,revision:a2.revision,...move});
      assert.equal(updated.revision,a2.revision+1);
    }
  }
 }finally{await restored.stop();}
});
