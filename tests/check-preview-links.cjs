'use strict';
const {chromium}=require('playwright-core');
const fs=require('node:fs');
const base='ibraheemodeh/fattet-l3bet';
const ref='1f8a3a0dfbcac063d7eb6aea4a5b94b49d8ee4e6';
const candidates=[
 ['raw-githack','https://raw.githack.com/'+base+'/'+ref+'/Fattet-L3bet.html'],
 ['htmlpreview-branch','https://htmlpreview.github.io/?https://github.com/'+base+'/blob/ui/trix-kingdom-score-crowns-20261208/Fattet-L3bet.html'],
 ['htmlpreview-blob','https://htmlpreview.github.io/?https://github.com/'+base+'/blob/'+ref+'/Fattet-L3bet.html'],
 ['htmlpreview-raw','https://htmlpreview.github.io/?https://raw.githubusercontent.com/'+base+'/'+ref+'/Fattet-L3bet.html'],
 ['dedicated-github-pages','https://ibraheemodeh.github.io/fattet-l3bet/preview/trix-kingdom-score-crowns-20261208.html'],
 ['github-pages','https://ibraheemodeh.github.io/fattet-l3bet/']
];
const cp=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(fs.existsSync);
async function main(){
 const browser=await chromium.launch({executablePath:cp,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try {
  for (const [label,url] of candidates) {
   const page=await browser.newPage({viewport:{width:1200,height:800}});
   try{
    const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
    await page.waitForTimeout(2500);
    const title=await page.title();
    if(await page.locator('[data-page="library"]').count())await page.locator('[data-page="library"]').first().click();
    const found=await page.locator('[data-launch="trix-complex"]').count();
    const message=await page.locator('body').innerText().catch(()=>'<unavailable>');
    let launched=false;
    let detail='';
    if(found){
     await page.locator('[data-launch="trix-complex"]').first().click();
     launched=await page.locator('.trix-kingdom-scores').count()===1;
     detail=(await page.locator('body').innerText().catch(()=>'' )).slice(0,180);
    }
    console.log(JSON.stringify({candidate:label,url,status:response?.status(),title,found,launched,detail,excerpt:message.slice(0,140)}));
   }catch(error){
    console.log(JSON.stringify({candidate:label,url,error:String(error).slice(0,400)}));
   }finally{await page.close()}
  }
  const restored='https://ibraheemodeh.github.io/fattet-l3bet/preview/trix-kingdom-score-crowns-20261208.html?restored=20261208';
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  await page.goto(restored,{waitUntil:'domcontentloaded',timeout:30000});
  await page.locator('[data-page="library"]').first().click();
  await page.locator('[data-launch="trix-complex-partner"]').first().click();
  await page.locator('.kingdom-results-panel').first().waitFor({state:'visible',timeout:15000});
  const info=await page.evaluate(()=>({
    title:document.title,
    tableCount:document.querySelectorAll('.kingdom-results-panel').length,
    cards:document.querySelectorAll('.kingdom-result-row').length,
    comparison:!!document.querySelector('.trix-summary-pair'),
    tokens:document.querySelector('.kingdom-results-panel')?.innerText.slice(0,300)
  }));
  console.log('RESTORED_TABLE='+JSON.stringify(info));
  const table=await page.locator('.kingdom-results-panel').first().screenshot({animations:'disabled'});
  const summary=await page.locator('.trix-summary-pair').first().screenshot({animations:'disabled'});
  const full=await page.screenshot({animations:'disabled'});
  console.log('RESTORED_TABLE_IMAGE='+table.toString('base64'));
  console.log('RESTORED_PAIR_IMAGE='+summary.toString('base64'));
  console.log('RESTORED_SCREEN_IMAGE='+full.toString('base64'));
  await page.close();
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exit(1)});
