'use strict';
/* 30s seat-clock freeze must not fail only because the Spider save
 * intentionally dropped old undo entries after localStorage quota. */
const fs=require('node:fs'),puppeteer=require('puppeteer-core');
const dir='test-output/spider-clock-compacted';fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const page=await browser.newPage();
 await page.goto('http://127.0.0.1:8765/preview/49-games-four-themes-theme3-main-20261210.html',{waitUntil:'domcontentloaded'});
 const result=await page.evaluate(()=>{
  const oldSet=Storage.prototype.setItem,issues=[],steps=[];
  try{
   Storage.prototype.setItem=function(key,value){
    if(key===KEY&&String(value).length>500000)throw new DOMException('forced 500k quota','QuotaExceededError');
    return oldSet.call(this,key,value);
   };
   localStorage.clear();createGame('spider');const s=active.state;
   for(let n=0;n<300;n++){
    if(n%5===4&&s.undos.length)Spider.undo(s);
    else if(s.stock.length>=10&&s.tableau.every(h=>h.length))Spider.draw(s);
    else{const moves=Spider.legal(s);if(!moves.length)break;const m=moves[0];Spider.move(s,m.from,m.index,m.to);}
   }
   save();
   const persisted=JSON.parse(localStorage.getItem(KEY));
   steps.push({phase:'before-freeze',undoLive:s.undos.length,undoSaved:persisted.active.state.undos.length,
    saved:savedComparability(persisted.active.state,s),compact:spiderSaveCompacted,cap:spiderStoredUndoLimit});
   if(!(spiderSaveCompacted&&persisted.active.state.undos.length<s.undos.length))
    issues.push('quota compaction not reached');
   const t=active.turnClock;
   if(!t){issues.push('turn clock missing');return {issues,steps};}
   t.startedAt=Date.now()-8500;t.remainingMs=30000;
   save();
   const before=approvedClockRemaining();
   syncApprovedTurnClock(true);
   const after={startedAt:t.startedAt,remainingMs:t.remainingMs,remainingLive:approvedClockRemaining()};
   steps.push({phase:'after-freeze',before,after});
   if(t.startedAt!==null)issues.push('clock_not_frozen_on_spider_compaction');
   if(t.remainingMs>24000||t.remainingMs<20000)issues.push('frozen_clock_did_not_retain_approx_21s');
   const snapshot=JSON.parse(localStorage.getItem(KEY));
   if(snapshot.active.turnClock?.startedAt!==null)issues.push('frozen_clock_not_stored');
   if(!savedComparability(snapshot.active.state,s))issues.push('frozen_save_corrupted_spider_board');
   syncApprovedTurnClock(false);
   const resumed=approvedClockRemaining();
   steps.push({phase:'resumed',resumed,startedAt:t.startedAt});
   if(resumed>25000||resumed<19000)issues.push('resume_reset_or_lost_time');
  }catch(e){issues.push('exception:'+String(e.stack||e).slice(0,1600));}
  finally{Storage.prototype.setItem=oldSet;}
  function savedComparability(stored,live){
   return JSON.stringify({...stored,undos:[]})===JSON.stringify({...live,undos:[]})&&
    JSON.stringify(stored.undos)===JSON.stringify(live.undos.slice(-stored.undos.length));
  }
  return {issues,steps};
 });
 const summary={passed:result.issues.length===0,...result};
 fs.writeFileSync(dir+'/summary.json',JSON.stringify(summary,null,2));
 console.log('SPIDER_CLOCK_FREEZE '+JSON.stringify(summary));
 if(!summary.passed)process.exitCode=1;
 await page.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
