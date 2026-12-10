'use strict';
const puppeteer=require('puppeteer-core');
const fs=require('node:fs');const path=require('node:path');
const dir='test-output/rtl-screenshot-diagnostics';fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await puppeteer.launch({headless:true,executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
 const rows=[];
 try{
 for(const id of ['mines','oldmaid','oono'])for(const width of [320,390]){
  const p=await b.newPage();await p.setViewport({width,height:844,deviceScaleFactor:1});
  await p.evaluateOnNewDocument(()=>{try{localStorage.clear()}catch{}});
  await p.goto('http://127.0.0.1:8765/dist/Fattet-L3bet.html',{waitUntil:'domcontentloaded'});
  await p.waitForSelector('[data-page="library"]');
  await p.evaluate(id=>{document.querySelector('[data-page="library"]').click();document.querySelector('[data-launch="'+id+'"]').click()},id);
  await p.waitForSelector('.play-surface');
  const m=await p.evaluate(()=>{const e=document.querySelector('.play-surface'),r=e.getBoundingClientRect();const board=document.querySelector('.mine-grid,.mines-grid,.mine-cell,.hidden-hand,.hand');return {scrollX:scrollX,scrollY:scrollY,innerWidth:innerWidth,docScrollWidth:document.documentElement.scrollWidth,bodyScrollWidth:document.body.scrollWidth,playRect:{x:r.x,y:r.y,width:r.width,right:r.right},boardRect:board?{x:board.getBoundingClientRect().x,right:board.getBoundingClientRect().right}:null}});
  await p.screenshot({path:path.join(dir,id+'-'+width+'-viewport.png'),fullPage:false});
  await p.screenshot({path:path.join(dir,id+'-'+width+'-fullpage.png'),fullPage:true});
  await p.$('.play-surface').then(e=>e.screenshot({path:path.join(dir,id+'-'+width+'-element.png')}));
  rows.push({id,width,...m});
  await p.close();
 }
 fs.writeFileSync(path.join(dir,'diagnostics.json'),JSON.stringify(rows,null,2));
 console.log('RTL DIAGNOSTICS '+JSON.stringify(rows));
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
