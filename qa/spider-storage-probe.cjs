'use strict';
/* Investigate a reproducible 1800-step Spider undo/restore mismatch.
   No game, storage or engine writes outside this read-only test. */
const fs=require('node:fs'),puppeteer=require('puppeteer-core');
const path='test-output/spider-storage';fs.mkdirSync(path,{recursive:true});
(async()=>{
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const page=await browser.newPage();await page.goto('http://127.0.0.1:8765/preview/49-games-four-themes-theme3-main-20261210.html',{waitUntil:'domcontentloaded'});
 const report=await page.evaluate(()=>{
  let x=101>>>0;const rng=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
  const old=Math.random;Math.random=rng;
  let snapshots=[],issues=[],steps=0;
  try{
   createGame('spider');
   const s=active.state;
   for(let n=0;n<1800;n++){
    steps=n;
    try{
     if(n%5===4&&s.undos.length)Spider.undo(s);
     else if(s.stock.length>=10&&s.tableau.every(h=>h.length))Spider.draw(s);
     else{const moves=Spider.legal(s);if(moves.length){const m=moves[0];Spider.move(s,m.from,m.index,m.to);}else break;}
    }catch(e){issues.push({step:n,type:'engine',message:String(e)});break;}
    if([49,99,199,299,399,599,799,999,1199,1399,1599,1799].includes(n)){
     const state=JSON.stringify(s);
     save();
     const storedText=localStorage.getItem(KEY);
     const parsed=storedText?JSON.parse(storedText):null;
     const restored=parsed?restoreData(parsed):null;
     const currentUndo=s.undos.length, savedUndo=parsed?.active?.state?.undos?.length??null;
     const currentMoves=s.moves,savedMoves=parsed?.active?.state?.moves??null;
     const same=!!restored?.active&&JSON.stringify(restored.active.state)===state;
     const record={step:n+1,currentMoves,currentUndo,serializedStateChars:state.length,
       rawProfileAndMatchChars:JSON.stringify({...data,active}).length,
       localStorageChars:storedText?.length||0,storedUndo:savedUndo,storedMoves:savedMoves,
       storageOK,same,phase:s.phase,completed:s.completed.length};
     snapshots.push(record);
     if(!same)issues.push({step:n,type:'restore-mismatch',record});
     if(!storageOK)issues.push({step:n,type:'storage-quota',record});
    }
   }
   return {steps,game:'spider',snapshots,issues,latest:{phase:s.phase,moves:s.moves,undos:s.undos.length}};
  }catch(e){return {steps,snapshots,issues:[...issues,{type:'exception',message:String(e.stack||e)}]};}
  finally{Math.random=old;}
 });
 fs.writeFileSync(path+'/report.json',JSON.stringify(report,null,2));
 console.log('SPIDER_STORAGE_SUMMARY '+JSON.stringify({steps:report.steps,checkpoints:report.snapshots?.length,issues:report.issues.map(x=>({step:x.step,type:x.type})),latest:report.latest,snapshots:report.snapshots}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
