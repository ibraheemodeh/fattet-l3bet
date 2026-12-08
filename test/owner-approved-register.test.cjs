'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const md=fs.readFileSync(path.join(root,'docs/OWNER_APPROVAL_50_GAMES.md'),'utf8');
const register=read('docs/OWNER_APPROVAL_50_GAMES.json');
const locks=fs.readdirSync(path.join(root,'docs/approval-locks')).filter(n=>/^\\d{4}\\.json$/.test(n)).sort();
const snaps=locks.map(p=>read('docs/approval-locks/'+p));
const current=snaps.at(-1);
const latestApproved=register.games.filter(g=>g.ownerApproval.locked).map(g=>({
 number:g.number,id:g.id,ownerApproval:g.ownerApproval,
 frozenDecisions:g.frozenDecisions,inheritedSharedDecisions:g.inheritedSharedDecisions
}));
function assertUnique(items,label){assert.equal(new Set(items).size,items.length,label+' must be unique')}

test('register contains exactly 50 games in catalog order without duplication',()=>{
 assert.equal(register.games.length,50);
 const catalog=require(path.join(root,'src/catalog.js'));
 assert.equal(catalog.length,50);
 assert.deepEqual(register.games.map(g=>g.id),catalog.map(g=>g.id));
 assert.deepEqual(register.games.map(g=>g.number),Array.from({length:50},(_,i)=>i+1));
 assertUnique(register.games.map(g=>g.id),'game ids');
 for(const [i,g] of register.games.entries()){
  assert.equal(g.name,catalog[i].name);
  assert.equal(g.engine,catalog[i].engine);
  assert.equal(g.category,catalog[i].category);
 }
});

test('approval count is from explicit owner decisions, not technical offline flags',()=>{
 const list=register.games.filter(g=>g.ownerApproval.locked);
 assert.equal(register.counts.total,50);
 assert.equal(list.length,register.counts.approvedByOwnerOffline);
 assert.equal(register.counts.awaitingOwner,50-list.length);
 assert.equal(register.counts.networkApproved,0);
 assert.deepEqual(list.map(g=>g.number),current.approvedGames.map(g=>g.number));
 assert.ok(register.games.every(g=>g.ownerApproval.network==='DEFERRED_UNTIL_50_OFFLINE_GAMES'));
 assert.ok(register.games.filter(g=>!g.ownerApproval.locked).every(g=>
  g.ownerApproval.status!=='APPROVED_OFFLINE_WEB'&&g.ownerApproval.decisionDate===null));
 assert.ok(list.every(g=>g.ownerApproval.decisionDate&&g.ownerApproval.status==='APPROVED_OFFLINE_WEB'));
});

test('the initial owner approvals and shared directives have a valid immutable lock',()=>{
 assert.ok(snaps.length>=1);
 assert.deepEqual(locks,locks.map((_,i)=>String(i+1).padStart(4,'0')+'.json'));
 assert.deepEqual(snaps.map(g=>g.revision),locks.map((_,i)=>i+1));
 assert.ok(current.authority&&current.authority.note);
 assert.equal(current.count,latestApproved.length);
 assert.deepEqual(current.sharedDecisions,register.sharedDecisions);
 assert.deepEqual(current.approvedGames,latestApproved);
 assertUnique(register.sharedDecisions.map(s=>s.id),'shared decision IDs');
 for(const g of latestApproved){
  assert.ok(g.frozenDecisions.length>0,'approved game needs locked decisions: '+g.id);
  assertUnique(g.frozenDecisions.map(d=>d.id),g.id+' decision IDs');
  assert.ok(g.frozenDecisions.every(d=>d.locked===true&&d.statement.length>12));
 }
});

test('new lock revisions require owner evidence and never rewrite old lock files',()=>{
 for(const [i,s] of snaps.entries()){
  assert.equal(s.revision,i+1);
  if(i>0){
   assert.ok(s.authority?.ownerQuote?.trim() && s.authority?.ownerDecisionDate && s.authority?.changedFields?.length,
    'Revision '+s.revision+' requires exact user approval, date, and changed fields');
  }
 }
 // When available, inspect the previous Git commit so even a push that modifies an
 // existing lock snapshot is rejected. The only allowed lock change is ADDING a new file.
 try{
  const before=execFileSync('git',['rev-parse','HEAD^'],{cwd:root,encoding:'utf8'}).trim();
  if(before){
   const output=execFileSync('git',['diff','--name-status',before,'HEAD','--','docs/approval-locks/'],{cwd:root,encoding:'utf8'});
   for(const line of output.trim().split('\n').filter(Boolean)){
    const [status,file]=line.split('\t');
    assert.equal(status,'A','previous immutable lock must never be modified or deleted: '+file);
    assert.ok(/^docs\/approval-locks\/\d{4}\.json$/.test(file));
   }
  }
 }catch(error){
  if(error?.name==='AssertionError')throw error;
  // In a local shallow checkout without a parent commit, the immutable lock
  // comparison above still applies. CI fetches all history to enforce append-only.
  if(process.env.CI)throw error;
 }
});

test('Markdown covers every single game and all frozen decision IDs',()=>{
 assert.ok(md.includes('المرجع الرسمي لاعتماد الألعاب الخمسين'));
 assert.equal((md.match(/^### \d{2} — /gm)||[]).length,50);
 for(const g of register.games){
  const title='### '+String(g.number).padStart(2,'0')+' — '+g.name;
  assert.ok(md.includes(title),'game missing in Markdown: '+g.id);
  for(const d of g.frozenDecisions)assert.ok(md.includes(d.id+' ['));
 }
 for(const s of register.sharedDecisions)assert.ok(md.includes(s.id+' · '));
 assert.ok(md.includes('## 5. سجل القرارات'));
});

test('no approved-game changes without a new approval event',()=>{
 for(const g of register.games.filter(x=>x.ownerApproval.locked))
  assert.ok(register.changeLog.some(c=>c.game===g.number&&c.kind==='OWNER_ACCEPT'));
 if(snaps.length>1){
  const prev=snaps.at(-2);
  assert.ok(current.date>=prev.date);
  for(const item of current.approvedGames){
   const old=prev.approvedGames.find(x=>x.id===item.id);
   if(old&&JSON.stringify(old)!==JSON.stringify(item))
    assert.ok(current.authority.changedFields.some(x=>x.startsWith(item.id+':')),
     'modified approved game must be named explicitly in owner authorization: '+item.id);
  }
 }
});

test('approved table and timer baseline pins are recorded',()=>{
 assert.equal(register.baselines.approvedWebPage.path,'index.html');
 assert.equal(register.baselines.approvedTrixResults.blobSha,'5e60472a26b28410d22d263553dd47c4be427b39');
 const shared=register.sharedDecisions.map(x=>x.text).join(' ');
 assert.ok(shared.includes('2×2')&&shared.includes('20 ثانية')&&shared.includes('آخر لمّة'));
 assert.ok(register.games[4].frozenDecisions.some(x=>x.statement.includes('20 ثانية')));
 assert.equal(register.games[6].ownerApproval.locked,false);
});
