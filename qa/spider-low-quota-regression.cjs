'use strict';
/* Force a 500k-character localStorage quota, proving the Spider fallback
 * saves the actual board and remembers a smaller successful undo cap.
 * No app engine code changes. */
const fs=require('node:fs'),puppeteer=require('puppeteer-core');
const out='test-output/spider-low-quota';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const page=await browser.newPage();await page.goto('http://127.0.0.1:8765/preview/49-games-four-themes-theme3-main-20261210.html',{waitUntil:'domcontentloaded'});
 const result=await page.evaluate(()=>{
  let x=101>>>0;const random=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
  const oldRandom=Math.random,original=Storage.prototype.setItem;
  const issues=[],snapshots=[];Math.random=random;
  Storage.prototype.setItem=function(key,value){
   if(key===KEY&&String(value).length>500000)throw new DOMException('Injected 500k quota','QuotaExceededError');
   return original.call(this,key,value);
  };
  try{
   localStorage.clear();createGame('spider');const s=active.state;
   for(let n=0;n<360;n++){
    if(n%5===4&&s.undos.length)Spider.undo(s);
    else if(s.stock.length>=10&&s.tableau.every(h=>h.length))Spider.draw(s);
    else{const moves=Spider.legal(s);if(moves.length){const m=moves[0];Spider.move(s,m.from,m.index,m.to);}else break;}
    if([139,239,359].includes(n)){
     save();const raw=localStorage.getItem(KEY);
     const parsed=JSON.parse(raw),persisted=parsed.active.state;
     const same=JSON.stringify({...s,undos:[]})===JSON.stringify({...persisted,undos:[]});
     const historyExact=JSON.stringify(persisted.undos)===JSON.stringify(s.undos.slice(-persisted.undos.length));
     snapshots.push({step:n+1,undo:s.undos.length,storedUndo:persisted.undos.length,chars:raw.length,
      storageOK,compacted:spiderSaveCompacted,cap:spiderStoredUndoLimit,same,historyExact});
     if(raw.length>500000||!storageOK||!same||!historyExact)issues.push('invalid checkpoint '+(n+1));
    }
   }
   if(!spiderSaveCompacted||spiderStoredUndoLimit!==64)
    issues.push('did not remember last successful cap=64');
  }catch(e){issues.push(String(e.stack||e));}
  finally{Storage.prototype.setItem=original;Math.random=oldRandom;}
  return {snapshots,issues};
 });
 const summary={passed:result.issues.length===0,...result};
 fs.writeFileSync(out+'/summary.json',JSON.stringify(summary,null,2));
 console.log('SPIDER_LOW_QUOTA_SUMMARY '+JSON.stringify(summary));
 if(!summary.passed)process.exitCode=1;
 await page.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
