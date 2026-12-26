'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {open,latest}=require('../v3/engine.cjs');
const {connect}=require('../v3/provider.cjs');
const {FIELDS,normalizeTree,candidatePacket,reviewPacket}=require('../team/program-tree.cjs');
const exampleTree=()=>Object.fromEntries(FIELDS.map(k=>[k,'Specific example '+k]));
const source='1'.repeat(40);
function setup(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v3-'));
 const db=open(dir);
 t.after(()=>{db.close();fs.rmSync(dir,{recursive:true,force:true});});
 const add=(opts={})=>db.enqueue({source,task:'private task',model:'fixture',...opts});
 return {db,dir,add};
}
const reply=(role,decision='OK')=>({text:JSON.stringify({decision,summary:role,note:'note-'+role}),tokens:2});
const fake=generate=>async()=>({identity:'test',generate:async(p,r)=>{
 const response=await generate(p,r);
 try{const x=JSON.parse(response.text);
  if(p.includes('Include "tree"')&&!Object.hasOwn(x,'tree'))x.tree=exampleTree();
  if(r.startsWith('review:')&&!Object.hasOwn(x,'reviewVersion'))x.reviewVersion=JSON.parse(p.split('\n').at(-1)).reviewVersion;
  return {...response,text:JSON.stringify(x)};
 }catch{return response;}
}});
test('eight initial roles, seven final digest reviews and redacted dashboard',async t=>{
 const {db,dir,add}=setup(t);add();
 let peak=0,n=0;
 const j=await db.work({source,connect:fake(async(p,r)=>{
  if(r==='qa')assert.ok(p.includes('"developer","OK"'));
  if(r==='brian')assert.ok(p.includes('"auditor","OK"'));
  peak=Math.max(peak,++n);await new Promise(resolve=>setImmediate(resolve));n--;return reply(r);
 })});
 assert.equal(j.status,'PROPOSAL');assert.equal(peak,3);assert.equal(j.ownerApproved,false);
 const view=latest(dir);assert.equal(view.roles.length,8);assert.equal(view.tokens,30);assert.equal(j.ownerReview.status,'FIXTURE_ONLY');assert.equal(Object.keys(j.ownerReview.reviews).length,7);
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
 assert.equal(j.status,'BLOCKED');assert.equal(j.round,2);assert.equal(j.events.length,24);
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
 return {text:JSON.stringify({decision:'OK',summary:r,note:'',...(r==='architect'?{tree:Object.fromEntries(require('./brain/team/program-tree.cjs').FIELDS.map(k=>[k,'sample '+k]))}:{})})};
 }})});`;
 const child=require('node:child_process').spawnSync(process.execPath,['-e',script,dir],{cwd:path.join(__dirname,'../..'),timeout:8000});
 assert.equal(child.status,17);assert.equal(db.get(id).status,'RUNNING');
 const j=await db.work({source,connect});
 assert.equal(j.status,'PROPOSAL');assert.equal(j.attempts['0-architect'],1);
 assert.equal(j.events.filter(e=>e.state==='INTERRUPTED').length,1);
});

test('research precedes architecture and every specialist reviews exact final tree',async t=>{
 const {db,add}=setup(t);add({model:'local-test'});const calls=[];
 const j=await db.work({source,connect:fake(async(p,r)=>{
  calls.push(r);
  if(r==='architect')assert.ok(p.includes('"researcher","OK"'));
  if(r==='developer'||r==='designer')assert.ok(p.includes('architectDraft'));
  if(r.startsWith('review:')){const input=JSON.parse(p.split('\n').at(-1));assert.deepEqual(input.proposal.tree,exampleTree());assert.deepEqual(input.proposal.draft,exampleTree());assert.equal(Object.keys(input.proposal.reports).length,8);assert.equal(input.reviewVersion,'sha256:'+require('node:crypto').createHash('sha256').update(JSON.stringify(input.proposal),'utf8').digest('hex'));}
  return reply(r);
 })});
 assert.equal(j.status,'PROPOSAL');assert.deepEqual(calls.slice(0,2),['researcher','architect']);assert.equal(calls[7],'brian');
 assert.equal(j.ownerReview.status,'PENDING_EXPLICIT_OWNER_APPROVAL');
 assert.equal(j.ownerReview.ownerApproved,false);assert.equal(j.ownerReview.implementationAuthorized,false);assert.equal(j.ownerReview.releaseAuthorized,false);
 assert.equal(Object.keys(j.ownerReview.reviews).length,7);
 assert.ok(Object.values(j.ownerReview.reviews).every(x=>x.reviewVersion===j.ownerReview.version));
 const altered=structuredClone(j);altered.outputs.brian.tree.completeModuleTree+=' altered';
 assert.notEqual(candidatePacket(altered).version,j.ownerReview.version);assert.equal(reviewPacket(altered),null);
 const missing=structuredClone(j);delete missing.reviews.qa;assert.equal(reviewPacket(missing),null);
 const missingRole=structuredClone(j);delete missingRole.outputs.researcher;assert.equal(reviewPacket(missingRole),null);
});
test('missing architect tree never reaches Brian or owner review',async t=>{
 const {db,add}=setup(t);const {id}=add();
 const j=await db.work({source,id,connect:fake(async(p,r)=>r==='architect'?{text:JSON.stringify({decision:'OK',summary:'incomplete',note:'',tree:{purposeAndScope:'partial'}})}:reply(r))});
 assert.equal(j.status,'PAUSED');assert.equal(j.outputs.architect,undefined);assert.equal(j.outputs.brian,undefined);assert.equal(j.ownerReview,undefined);
 assert.throws(()=>normalizeTree({...exampleTree(),unexpected:'bad'}));
});
test('wrong review digest fails closed and cannot manufacture approval',async t=>{
 const {db,add}=setup(t);const {id}=add();
 const j=await db.work({source,id,connect:fake(async(p,r)=>r==='review:qa'?{text:JSON.stringify({decision:'OK',summary:'wrong',note:'',reviewVersion:'sha256:'+'0'.repeat(64)})}:reply(r))});
 assert.equal(j.status,'PAUSED');assert.equal(j.reviews.qa,undefined);assert.equal(j.ownerReview,undefined);assert.equal(j.ownerApproved,false);
});
test('final review objection forces a new version and all seven new reviews',async t=>{
 const {db,add}=setup(t);add();let reject=true;
 const j=await db.work({source,connect:fake(async(p,r)=>{if(r==='review:qa'&&reject){reject=false;return reply('review conflict','BLOCK');}return reply(r);})});
 assert.equal(j.status,'PROPOSAL');assert.equal(j.round,1);assert.equal(j.reviewHistory[0].reviews.qa.decision,'BLOCK');
 assert.notEqual(j.reviewHistory[0].version,j.ownerReview.version);
 assert.ok(Object.values(j.ownerReview.reviews).every(x=>x.reviewVersion===j.ownerReview.version));
 assert.equal(j.ownerReview.implementationAuthorized,false);
});
test('solo remains draft-only and cannot create owner approval packet',async t=>{
 const {db,dir,add}=setup(t);add({mode:'solo'});
 const j=await db.work({source,connect:fake(async(p,r)=>reply(r))});
 assert.equal(j.ownerReview,null);assert.equal(latest(dir).reviewStatus,'DRAFT_ONLY');assert.equal(latest(dir).implementationAuthorized,false);
});
