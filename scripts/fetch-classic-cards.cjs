'use strict';
/* Reproducible CC0 deck import. Run only on approved source commit.
 * Source: https://github.com/letele/playing-cards
 * Original: https://www.me.uk/cards/ (Adrian Kennard, CC0 1.0).
 * This script writes to src/assets/cards. No runtime network dependency.
 */
const fs=require('node:fs');
const path=require('node:path');
const https=require('node:https');
const SOURCE_COMMIT='865a78eb940c1232e4b21523577c8fca52f694fe';
const SOURCE_BASE='https://raw.githubusercontent.com/letele/playing-cards/'+SOURCE_COMMIT+'/assets/';
const dest=path.join(__dirname,'..','src','assets','cards');
const SUITS=['S','H','D','C'];
const RANKS=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const keys=SUITS.flatMap(s=>RANKS.map(rank=>s+'-'+rank));
function fetchText(url,attempt=0){
 return new Promise((resolve,reject)=>{
  const req=https.get(url,{headers:{'User-Agent':'FattetL3bet-CC0-asset-import/1.0','Accept':'image/svg+xml'}},res=>{
   const status=res.statusCode||0;
   if(status>=300&&status<400&&res.headers.location){
    res.resume();
    const target=new URL(res.headers.location,url);
    if(target.hostname!=='raw.githubusercontent.com')return reject(new Error('Unexpected asset host'));
    return fetchText(target.href,attempt).then(resolve,reject);
   }
   if(status!==200){res.resume();return reject(new Error('Card download HTTP '+status+' '+url))}
   const parts=[];let length=0;
   res.on('data',chunk=>{length+=chunk.length;if(length>100000){req.destroy(new Error('Unexpected large SVG: '+url));return;}parts.push(chunk)});
   res.on('end',()=>resolve(Buffer.concat(parts).toString('utf8')));
   res.on('error',reject);
  });
  req.setTimeout(20000,()=>req.destroy(new Error('Card source timeout')));
  req.on('error',err=>{
   if(attempt<2)setTimeout(()=>fetchText(url,attempt+1).then(resolve,reject),300*(attempt+1));
   else reject(err);
  });
 });
}
(async()=>{
 fs.mkdirSync(dest,{recursive:true});
 for(let i=0;i<keys.length;i+=4){
  await Promise.all(keys.slice(i,i+4).map(async key=>{
   const svg=await fetchText(SOURCE_BASE+encodeURIComponent(key)+'.svg');
   if(!/^<\?xml/.test(svg)||!/<svg[\s>]/.test(svg)||!/<\/svg>\s*$/.test(svg)
     ||!svg.includes('viewBox')||svg.length<650)throw new Error('Bad SVG: '+key);
   if(/<script\b|onload\s*=|<foreignObject\b/i.test(svg))throw new Error('Unsafe SVG: '+key);
   fs.writeFileSync(path.join(dest,key+'.svg'),svg,'utf8');
  }));
 }
 const saved=fs.readdirSync(dest).filter(x=>/^[SHDC]-(?:[2-9]|10|[JQKA])\.svg$/.test(x));
 if(saved.length!==52)throw Error('Expected 52 card SVGs; got '+saved.length);
 fs.writeFileSync(path.join(dest,'SOURCE.md'),
  '# Standard English-pattern playing cards\n\n'+
  'All 52 SVG assets in this folder are sourced from [letele/playing-cards](https://github.com/letele/playing-cards) at commit '+SOURCE_COMMIT+'.\n\n'+
  'The deck is based on Adrian Kennard’s classic English-style SVG cards and distributed under the CC0 1.0 Universal public-domain dedication. [Original project](https://www.me.uk/cards/) and [CC0 license](https://creativecommons.org/publicdomain/zero/1.0/).\n\n'+
  'The designs are stored locally for offline use; there is no remote image dependency during gameplay. Files are not proprietary Jawaker graphics.\n');
 console.log('Downloaded and checked '+saved.length+' classic CC0 card SVGs.');
})().catch(err=>{console.error(err);process.exitCode=1;});
