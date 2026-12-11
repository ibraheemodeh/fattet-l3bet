'use strict';
const fs=require('node:fs'),puppeteer=require('puppeteer-core');
const out='test-output/spider-quota-fixed';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const page=await browser.newPage();await page.goto('http://127.0.0.1:8765/preview/49-games-four-themes-theme3-main-20261210.html',{waitUntil:'domcontentloaded'});
 const result=await page.evaluate(()=>{
  let x=101>>>0;const rng=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
  const oldRandom=Math.random;Math.random=rng;
  const issues=[],checkpoints=[];let before=null;
  try{
   createGame('spider');const s=active.state;
   for(let n=0;n<1800;n++){
    if(n%5===4&&s.undos.length)Spider.undo(s);
    else if(s.stock.length>=10&&s.tableau.every(h=>h.length))Spider.draw(s);
    else{const moves=Spider.legal(s);if(moves.length){const m=moves[0];Spider.move(s,m.from,m.index,m.to);}else break;}
    if([1199,1599,1799].includes(n)){
     const fullUndoLen=s.undos.length;
     const beforeBasic=JSON.stringify({...s,undos:[]});
     save();
     const raw=localStorage.getItem(KEY),parsed=JSON.parse(raw);
     const stored=parsed.active?.state;
     const storedBasic=JSON.stringify({...stored,undos:[]});
     const kept=stored?.undos||[];
     const historySuffix=s.undos.slice(-kept.length);
     const sameHistory=JSON.stringify(kept)===JSON.stringify(historySuffix);
     const sameGame=storedBasic===beforeBasic;
     const checkpoint={step:n+1,fullUndoLen,keptUndoLen:kept.length,
      fullStateChars:JSON.stringify(s).length,storedChars:raw.length,
      storageOK,compacted:spiderSaveCompacted,sameGame,sameHistory};
     checkpoints.push(checkpoint);
     if(!storageOK||!sameGame||!sameHistory||kept.length>fullUndoLen)issues.push({type:'checkpoint-broken',checkpoint});
     if(n===1799){
      if(fullUndoLen<950)issues.push({type:'not-long-enough',fullUndoLen});
      if(kept.length>256)issues.push({type:'quota-not-bounded',keptUndoLen:kept.length});
      if(!spiderSaveCompacted)issues.push({type:'no-compaction-trigger'});
      before={key:active.key,state:storedBasic,undo:kept.length,
        moves:stored.moves,theme:parsed.profile.roomTheme};
     }
    }
   }
  }catch(e){issues.push({type:'exception',message:String(e.stack||e).slice(0,2500)});}
  finally{Math.random=oldRandom;}
  return {issues,checkpoints,before};
 });
 if(result.before){
  await page.reload({waitUntil:'domcontentloaded'});
  result.after=await page.evaluate(()=>{
   resumeGame();
   const s=active.state;
   const raw=JSON.parse(localStorage.getItem(KEY));
   const t=raw.active?.state;
   return {id:active.id,key:active.key,phase:s.phase,moves:s.moves,undo:s.undos.length,
    boardIsStored:JSON.stringify(s)===JSON.stringify(t),
    basic:JSON.stringify({...s,undos:[]}),theme:raw.profile.roomTheme};
  });
  const b=result.before,a=result.after;
  if(a.id!=='spider'||a.key!==b.key||a.moves!==b.moves||a.undo!==b.undo||a.basic!==b.state||a.theme!==b.theme||!a.boardIsStored)
   result.issues.push({type:'reload-lost-game',before:b,after:{...a,basic:undefined}});
  // Undo is still usable with the retained most recent checkpoint.
  result.undo=await page.evaluate(()=>{
   const s=active.state,before=s.moves,remaining=s.undos.length;
   try{Spider.undo(s);return {success:true,before,after:s.moves,remaining,afterUndo:s.undos.length};}
   catch(e){return {success:false,error:String(e),before,remaining};}
  });
  if(!result.undo?.success||result.undo.after!==result.undo.before-1)
   result.issues.push({type:'retained-undo-unusable',undo:result.undo});
 }
 const summary={cases:result.checkpoints.length,passed:result.issues.length===0,
  issues:result.issues,checkpoints:result.checkpoints,
  reloaded:result.after?{id:result.after.id,moves:result.after.moves,undo:result.after.undo,boardIsStored:result.after.boardIsStored}:null,
  undo:result.undo};
 fs.writeFileSync(out+'/summary.json',JSON.stringify(summary,null,2));
 console.log('SPIDER_FIXED_QUOTA_SUMMARY '+JSON.stringify(summary));
 if(summary.issues.length)process.exitCode=1;
 await page.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
