'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {open,latest}=require('../v3/engine.cjs');
const {connect}=require('../v3/provider.cjs');
const source='1'.repeat(40);
function setup(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v3-'));
 const db=open(dir);
 t.after(()=>{db.close();fs.rmSync(dir,{recursive:true,force:true});});
 const add=(opts={})=>db.enqueue({source,task:'private task',model:'fixture',...opts});
 return {db,dir,add};
}
const reply=(role,decision='OK')=>({text:JSON.stringify({decision,summary:role,note:'note-'+role}),tokens:2});
const fake=generate=>async()=>({identity:'test',generate});
test('seven handoffs and redacted dashboard',async t=>{
 const {db,dir,add}=setup(t);add();
 let peak=0,n=0;
 const j=await db.work({source,connect:fake(async(p,r)=>{
  if(r==='qa')assert.ok(p.includes('"developer","OK"'));
  if(r==='brian')assert.ok(p.includes('"auditor","OK"'));
  peak=Math.max(peak,++n);await new Promise(resolve=>setImmediate(resolve));n--;return reply(r);
 })});
 assert.equal(j.status,'PROPOSAL');assert.equal(peak,2);assert.equal(j.ownerApproved,false);
 const view=latest(dir);assert.equal(view.roles.length,7);assert.equal(view.tokens,14);
 assert.ok(!JSON.stringify(view).includes('private task'));
});
test('pause and reopen without repeating completed roles',async t=>{
 const {db,dir,add}=setup(t);const {id}=add();
 const first=await db.work({source,connect:fake(async(p,r)=>r==='designer'?{text:'invalid'}:reply(r))});
 assert.equal(first.status,'PAUSED');
 const second=open(dir);
 try{
 const j=await second.work({source,id,connect:fake(async(p,r)=>reply(r))});
 assert.equal(j.status,'PROPOSAL');assert.equal(j.attempts['0-developer'],1);assert.equal(j.attempts['0-designer'],2);
 }finally{second.close();}
});
test('repeated failed provider stops after three attempts',async t=>{
 const {db,add}=setup(t);const {id}=add();
 for(let n=0;n<3;n++)await db.work({source,id,connect:fake(async()=>{throw Error('offline');})});
 assert.equal(db.get(id).status,'BLOCKED');await assert.rejects(db.work({source,id,connect}));
});
test('a dissenting auditor cannot be overridden by Brian',async t=>{
 const {db,add}=setup(t);add();
 const j=await db.work({source,connect:fake(async(p,r)=>reply(r,r==='auditor'?'BLOCK':'OK'))});
 assert.equal(j.status,'BLOCKED');assert.equal(j.round,2);assert.equal(j.events.length,21);
});
test('correction round conveys conflict and preserves history',async t=>{
 const {db,add}=setup(t);add();let once=true;
 const j=await db.work({source,connect:fake(async(p,r)=>{
 if(r==='qa'&&once){once=false;return reply('missing-data','BLOCK');}
 if(r==='architect'&&!once)assert.ok(p.includes('missing-data'));
 return reply(r);
 })});
 assert.equal(j.status,'PROPOSAL');assert.equal(j.history[0].qa.decision,'BLOCK');
});
test('priority, solo, empty queue and SHA drift',async t=>{
 const {db,add}=setup(t);add();const j=add({priority:0,mode:'solo'});
 await assert.rejects(db.work({source:'2'.repeat(40),connect}));
 const a=await db.work({source,connect});assert.equal(j.id,a.id);assert.equal(a.events.length,1);
 await db.work({source,connect});assert.equal(await db.work({source,connect}),null);
});
test('previous note is role and project scoped',async t=>{
 const {db,add}=setup(t);
 for(const scope of ['one','one','two']){
  add({scope});const j=await db.work({source,connect:fake(async(p,r)=>reply(r))});
  assert.equal(j.status,'PROPOSAL');
  if(scope==='two')assert.deepEqual(j.memory,{});
  else if(db.all().length===2)assert.equal(j.memory.qa,'note-qa');
 }
});
test('exclusive worker lock guards simultaneous runs',async t=>{
 const {db,add}=setup(t);add();
 const j=await db.work({source,connect:fake(async(p,r)=>{
 if(r==='architect')await assert.rejects(db.work({source,connect}),/locked/);
 return reply(r);
 })});assert.equal(j.status,'PROPOSAL');
});
test('local adapter checks digest, endpoint, counters and remote tags',async()=>{
 const mock=async(url,opts)=>{
  assert.ok(url.startsWith('http://127.0.0.1:11434/api/'));assert.equal(opts.redirect,'error');
  if(url.endsWith('tags'))return {ok:true,json:async()=>({models:[{name:'test:1',size:20,digest:'f'.repeat(64)}]})};
  return {ok:true,text:async()=>JSON.stringify({model:'test:1',done:true,prompt_eval_count:7,eval_count:3,response:reply('qa').text})};
 };
 const p=await connect('test:1',mock);assert.equal((await p.generate('abc')).tokens,10);
 await assert.rejects(connect('test:cloud',mock));await assert.rejects(connect('missing',mock));
});
test('process exit during handoff releases lock and next worker resumes',async t=>{
 const {add,db,dir}=setup(t);const {id}=add();
 const script=`
 const db=require('./brain/v3/engine.cjs').open(process.argv[1]);
 db.work({source:'1'.repeat(40),connect:async()=>({identity:'fixture',generate:async(p,r)=>{
 if(r==='developer')process.exit(17);
 return {text:JSON.stringify({decision:'OK',summary:r,note:''})};
 }})});`;
 const child=require('node:child_process').spawnSync(process.execPath,['-e',script,dir],{cwd:path.join(__dirname,'../..'),timeout:8000});
 assert.equal(child.status,17);assert.equal(db.get(id).status,'RUNNING');
 const j=await db.work({source,connect});
 assert.equal(j.status,'PROPOSAL');assert.equal(j.attempts['0-architect'],1);
 assert.equal(j.events.filter(e=>e.state==='INTERRUPTED').length,1);
});
