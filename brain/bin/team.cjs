'use strict';
const {open,stats}=require('../v3/engine.cjs');
const {connect}=require('../v3/provider.cjs');
const {execFileSync}=require('node:child_process');
function source(){
 const git=(...args)=>execFileSync('git',['--no-replace-objects',...args],{cwd:require('node:path').join(__dirname,'../..'),encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
 if(git('branch','--show-current')!=='brain/independent-lab'||git('status','--porcelain','--untracked-files=normal'))
  throw Error('Use a clean Brian lab checkout');
 return git('rev-parse','HEAD');
}
async function main([cmd,arg,task,mode='team',priority='2',scope='default']){
 const db=open();
 try{
  if(cmd==='list'){let head=null;try{head=source();}catch{}return db.all().map(j=>stats(j,head));}
  if(cmd==='show'){
   const j=db.get(arg);let head=null;try{head=source();}catch{}const view=stats(j,head);
   return {...j,ownerReview:view.reviewVersion?require('../team/program-tree.cjs').reviewPacket(j):null,
    ownerApproved:false,implementationAuthorized:false,releaseAuthorized:false};
  }
  if(cmd==='add')return stats(db.enqueue({model:arg,task,source:source(),mode,priority:Number(priority),scope}));
  if(cmd==='next'||cmd==='resume'&&arg){
   const result=await db.work({id:cmd==='resume'?arg:undefined,source:source(),connect});
   if(!result)return {status:'EMPTY'};
   if(result.status!=='PROPOSAL')process.exitCode=2;
   return {...stats(result),proposal:result.outputs.brian?.summary,ownerReview:result.ownerReview??null,ownerApproved:false,implementationAuthorized:false,releaseAuthorized:false};
  }
  throw Error('Use add, next, resume, list or show');
 }finally{db.close();}
}
if(require.main===module)main(process.argv.slice(2)).then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{
 console.error(e.code==='ERR_SQLITE_ERROR'?'Check local database or active worker':e.message==='fetch failed'?'Local model offline':e.message);
 process.exitCode=1;
});

module.exports={source,main};
