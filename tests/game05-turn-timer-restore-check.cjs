'use strict';
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const browserPath=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(fs.existsSync);
assert.ok(browserPath,'Chrome must exist');
const url='https://ibraheemodeh.github.io/fattet-l3bet/preview/trix-kingdom-score-crowns-20261208.html';
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:browserPath,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const resp=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
   assert.equal(resp.status(),200);
   await page.locator('[data-page="library"]').first().click();
   await page.locator('[data-launch="trix-complex-partner"]').first().click();
   await page.locator('.kingdom-results-panel').first().waitFor({state:'visible',timeout:10000});
   assert.equal(await page.locator('.kingdom-result-row').count(),4,'Four kingdom result boxes missing');
   assert.equal(await page.locator('.trix-summary-pair .last-trick-panel,.trix-summary-pair .trix-empty-last-trick').count(),1,'Last trick missing');

   // Force a legitimate local human contract turn to observe a full 20-second clock.
   await page.evaluate(()=>{
    const key='fattet-l3bet-v1';
    const data=JSON.parse(localStorage.getItem(key));
    if(!data?.active?.state)throw Error('Missing saved game');
    const s=data.active.state;
    s.kind='trix';
    s.variant='trix-complex-partner';
    s.complex=true;
    s.partner=true;
    s.king=0;
    s.turn=0;
    s.kingdom=1;
    s.phase='contract';
    s.contract=null;
    s.remaining=['complex','sequence'];
    data.active.game05TurnClock=null;
    delete data.active.game05TurnClock;
    localStorage.setItem(key,JSON.stringify(data));
   });
   await page.reload({waitUntil:'domcontentloaded',timeout:30000});
   const resume=page.locator('[data-action="resume"]').first();
   if(await resume.count())await resume.click();
   await page.locator('[data-game05-turn-ring="0"]').first().waitFor({state:'visible',timeout:10000});
   const ring=page.locator('[data-game05-turn-ring]');
   assert.equal(await ring.count(),1,'Exactly one active ring expected');
   const initial=await ring.first().evaluate(el=>{
    const css=getComputedStyle(el,'::before');
    const label=el.getAttribute('aria-label');
    return {start:el.getAttribute('data-turn-seconds'),label,anim:css.animationName,duration:css.animationDuration,angle:css.getPropertyValue('--trix-turn-angle').trim()};
   });
   assert.ok(Number(initial.start)>=18&&Number(initial.start)<=20,JSON.stringify(initial));
   assert.match(initial.anim,/trixTurnCountdown/);
   assert.match(initial.label,/المتبقي/);
   await page.waitForTimeout(1300);
   const after=await ring.first().evaluate(el=>getComputedStyle(el,'::before').getPropertyValue('--trix-turn-angle').trim());
   assert.notEqual(after,initial.angle,'Countdown progress CSS angle must advance');
   console.log('TIMER_PASS '+JSON.stringify({width,initial,after}));
   assert.deepEqual(errors,[],'No page JS exceptions');
   await page.close();
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
