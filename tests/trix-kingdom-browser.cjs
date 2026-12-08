'use strict';
/* Real Chromium smoke checks for the four-kingdom results panel. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const htmlUrl=pathToFileURL(path.join(__dirname,'..','Fattet-L3bet.html')).href;
const output=path.join(__dirname,'..','test-artifacts');
fs.mkdirSync(output,{recursive:true});
const chromePaths=[
 process.env.CHROME_PATH,
 '/usr/bin/google-chrome',
 '/usr/bin/google-chrome-stable',
 '/usr/bin/chromium',
 '/usr/bin/chromium-browser'
].filter(Boolean);
const chromePath=chromePaths.find(fs.existsSync);
assert.ok(chromePath, 'Chrome/Chromium executable is required on this CI runner');

async function run(){
 const browser=await chromium.launch({executablePath:chromePath,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 let checked=0;
 try {
  for(const [label,viewport] of [
   ['desktop',{width:1440,height:900}],
   ['tablet',{width:768,height:1024}],
   ['phone',{width:390,height:844}],
   ['narrow-phone',{width:320,height:700}]
  ]){
   const context=await browser.newContext({viewport,deviceScaleFactor:1});
   const page=await context.newPage();
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(htmlUrl,{waitUntil:'load',timeout:45000});
   await page.locator('[data-page="library"]').first().click();
   await page.locator('[data-launch="trix-complex"]').first().click();
   const board=page.locator('.trix-scoreboard');
   await board.waitFor({state:'visible',timeout:10000});
   assert.equal(await board.locator('.trix-kingdom-player').count(),4,label+': four player cards');
   assert.equal(await board.locator('.trix-kingdom-player.is-king').count(),1,label+': one current kingdom');
   assert.equal(await board.locator('.trix-round-code').count(),8,label+': two rounds for each of four kingdoms');
   const rect=await board.boundingBox();
   assert.ok(rect && rect.width>200,label+': panel missing');
   assert.ok(rect.x>=-1 && rect.x+rect.width<=viewport.width+1,label+': results overflow screen '+JSON.stringify(rect));
   const styles=await board.evaluate(el=>{
    const card=el.querySelector('.trix-kingdom-player');
    const cs=getComputedStyle(el),cardCss=getComputedStyle(card);
    const crown=el.querySelector('.is-king .trix-kingdom-crown');
    return {background:cs.backgroundColor,color:cs.color, cardColor:cardCss.color,
     crownColor:getComputedStyle(crown).color, scrollWidth:el.scrollWidth,clientWidth:el.clientWidth};
   });
   assert.equal(styles.background,'rgb(29, 38, 33)',label+': dark readable background required');
   assert.ok(styles.scrollWidth<=styles.clientWidth+3,label+': internal scoreboard overflow '+JSON.stringify(styles));
   const shot=await board.screenshot({path:path.join(output,'trix-kingdom-'+label+'.png')});
   if(label==='desktop'||label==='phone')console.log('TRIX_SCREENSHOT_'+label+'='+shot.toString('base64'));

   /* Simulate public round progression without exposing hidden opponent cards. */
   await page.evaluate(()=>{
    const data=JSON.parse(localStorage.getItem('fattet-l3bet-v1'));
    if(!data?.active?.state)throw Error('Saved game state unavailable');
    const state=data.active.state;
    state.kingdom=2;
    state.king=(state.king+1)%4;
    state.phase='play';
    state.contract='sequence';
    state.scores=[-85,25,0,160];
    state.history=[
      {kingdom:1,contract:'sequence',round:1},
      {kingdom:1,contract:'complex',round:2}
    ];
    localStorage.setItem('fattet-l3bet-v1',JSON.stringify(data));
   });
   await page.reload({waitUntil:'load'});
   await page.locator('[data-action="resume"]').first().click();
   const next=page.locator('.trix-scoreboard');
   assert.equal(await next.locator('.trix-round-code.is-done').count(),2,label+': finished first kingdom must fade');
   assert.equal(await next.locator('.trix-round-code.is-active').count(),1,label+': active round only');
   assert.equal(await next.locator('.trix-kingdom-player.is-king').count(),1,label+': next king only');
   assert.equal(await next.locator('[data-trix-player-total]').count(),4,label+': keep all personal results');
   const values=await next.locator('[data-trix-player-total]').allTextContents();
   assert.deepEqual(values,['-85','25','0','160'],label+': live score updates');
   await next.screenshot({path:path.join(output,'trix-kingdom-'+label+'-progress.png')});
   assert.deepEqual(errors,[],label+': uncaught page errors');

   /* Theme 2 should preserve all four counters and contrast. */
   if(label==='phone'){
    const themeButton=page.locator('[data-action="room-themes"]').first();
    if(await themeButton.count()){
     await themeButton.click();
     await page.locator('[data-room-theme="2"]').last().click();
     const themeBoard=page.locator('.trix-scoreboard');
     assert.equal(await themeBoard.locator('[data-trix-player-total]').count(),4,'theme 2 loses totals');
     const themeRect=await themeBoard.boundingBox();
     assert.ok(themeRect.x>=-1 && themeRect.x+themeRect.width<=viewport.width+1,'theme 2 results overflow');
     await themeBoard.screenshot({path:path.join(output,'trix-kingdom-phone-theme2.png')});
    }
   }
   checked++;
   console.log('PASS '+label+' '+JSON.stringify({viewport,rect,styles}));
   await context.close();
  }
  /* Full-engine round-trip: every legal step from deal to match end. */
  const matchPage=await browser.newPage();
  await matchPage.goto(htmlUrl,{waitUntil:'load',timeout:45000});
  for(const [variant,complex,roundCount] of [
    ['trix-complex',true,8],
    ['trix-complex-partner',true,8],
    ['trix',false,20]
  ]){
    const summary=await matchPage.evaluate(({variant,complex})=>{
      const engine=window.Trix;
      if(!engine)throw Error('Trix game engine not exported');
      const game=engine.create({variant,complex,partner:variant.includes('partner')});
      let steps=0,kingdomLog=[],previous=game.kingdom;
      while(game.phase!=='over'&&steps++<10000){
        if(game.phase==='roundEnd')engine.next(game);
        else engine.bot(game);
        if(game.kingdom!==previous){kingdomLog.push(game.kingdom);previous=game.kingdom;}
      }
      return {
        phase:game.phase,rounds:game.history.length,steps,kingdom:game.kingdom,
        kingdomsVisited:kingdomLog,
        historyMetadata:game.history.every(h=>Number.isInteger(h.kingdom)&&Number.isInteger(h.king)&&h.contract),
        scoresCorrect:game.scores.every((n,i)=>n===game.history.at(-1).scores[i]),
        finalScores:game.scores
      };
    },{variant,complex});
    assert.equal(summary.phase,'over',variant+': must finish the match');
    assert.equal(summary.rounds,roundCount,variant+': required completed rounds');
    assert.equal(summary.kingdom,4,variant+': all four kingdoms');
    assert.deepEqual(summary.kingdomsVisited,[2,3,4],variant+': visit each kingdom');
    assert.equal(summary.historyMetadata,true,variant+': all rounds retain their owner');
    assert.equal(summary.scoresCorrect,true,variant+': final scores agree with result history');
    console.log('PASS full Trix game '+variant+' '+JSON.stringify(summary));
  }
  await matchPage.close();
  console.log('PASS Chromium visual/layout rounds across '+checked+' viewport sizes');
 }finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
