'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright-core');
const url=process.env.PREVIEW_URL||'https://ibraheemodeh.github.io/fattet-l3bet/preview/trix-complex-partner-scoreboard-v2-20261207.html';
const executablePath=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(fs.existsSync);
assert.ok(executablePath,'Chrome missing');
const approved=[
  {id:'tarneeb',title:'طرنيب',trix:false},
  {id:'syrian',title:'طرنيب سوري ٤١',trix:false},
  {id:'400',title:'٤٠٠',trix:false},
  {id:'trix-complex',title:'تركس كمبلكس',trix:true},
  {id:'trix-complex-partner',title:'تركس كمبلكس شراكة',trix:true,timed:true},
  {id:'trix-partner',title:'تركس شراكة',trix:true}
];
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath,args:['--no-sandbox','--disable-dev-shm-usage']});
 let count=0;
 try{
  for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:700},{width:768,height:1024}]){
   for(const game of approved){
    if(viewport.width===320||viewport.width===768){
     if(!game.trix)continue;
    }
    const context=await browser.newContext({viewport,deviceScaleFactor:1});
    const page=await context.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:40000});
    await page.locator('[data-page="library"]').first().click();
    const launch=page.locator('[data-launch="'+game.id+'"]').first();
    await launch.waitFor({state:'visible',timeout:10000});
    await launch.click();
    await page.locator('body[data-active-game="'+game.id+'"]').waitFor({state:'attached',timeout:10000});
    if(game.trix){
     const panel=page.locator('.kingdom-results-panel').first();
     await panel.waitFor({state:'visible',timeout:10000});
     assert.equal(await panel.locator('.kingdom-result-row').count(),4,game.id+' four kingdoms');
     const pair=page.locator('.trix-summary-pair').first();
     assert.equal(await pair.count(),1,game.id+' results paired with last trick');
     const countAll=await page.locator('.trix-summary-pair > .kingdom-results-panel').count();
     assert.equal(countAll,1,game.id+' correct table container');
     const rect=await panel.boundingBox();
     assert.ok(rect&&rect.width>80&&rect.x>=-1&&rect.x+rect.width<=viewport.width+1,game.id+' panel within viewport '+JSON.stringify(rect));
     const beside=pair.locator('.last-trick-panel,.trix-empty-last-trick').first();
     assert.equal(await beside.count(),1,game.id+' last trick visible beside table');
     if(game.timed){
      await page.locator('[data-game05-turn-ring]').first().waitFor({state:'attached',timeout:4000});
      const ring=await page.locator('[data-game05-turn-ring]').first().getAttribute('data-turn-seconds');
      assert.ok(Number(ring)>0&&Number(ring)<=20,'20-second clock missing');
     }
    }else{
     const scoreboard=page.locator('.game-toolbar .scoreboard').first();
     await scoreboard.waitFor({state:'visible',timeout:10000});
     const label=await scoreboard.innerText();
     assert.ok(/\d/.test(label),game.id+' numerical score absent '+label);
     assert.equal(await page.locator('.kingdom-results-panel').count(),0,game.id+' should not show Trix kingdoms');
     if(game.id==='400')assert.equal(await scoreboard.locator('[data-400-team-total]').count(),2,'400 team totals');
    }
    assert.deepEqual(errors,[],game.id+' JS errors');
    console.log('PASS '+game.id+' at '+viewport.width+'px');
    count++;
    await context.close();
   }
  }
  console.log('SUCCESS: '+count+' approved-game/responsive scoreboard checks at '+url);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
