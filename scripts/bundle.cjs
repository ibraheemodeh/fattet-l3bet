const fs=require('node:fs');const path=require('node:path');
const root=path.join(__dirname,'..');fs.mkdirSync(path.join(root,'dist'),{recursive:true});
let html=fs.readFileSync(path.join(root,'src/index.html'),'utf8');
html=html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,'');
let styles=fs.readFileSync(path.join(root,'src/styles.css'),'utf8');
for(const asset of ['library-felt.webp','home-table.webp']){
 const bytes=fs.readFileSync(path.join(root,'src/assets',asset)).toString('base64');
 styles=styles.replace(`url("assets/${asset}")`,`url("data:image/webp;base64,${bytes}")`);
}
html=html.replace('<link rel="stylesheet" href="styles.css">',()=>'<style>'+styles+'</style>');
html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>'+fs.readFileSync(path.join(root,'src',file),'utf8').replace(/<\/script/gi,'<\\/script')+'</script>');
let chess=fs.readFileSync(path.join(root,'src/vendor/chess.mjs'),'utf8').replace(/export\s*\{[^}]*\};?\s*(?:\/\/[^\n]*)?\s*$/,'');
let app=fs.readFileSync(path.join(root,'src/app.js'),'utf8').replace(/^import[^\n]+\n/,'');
const deckRanks=[...Array.from({length:9},(_,i)=>String(i+2)),'J','Q','K','A'];
const classicCards={},refinedCards={};
for(const suit of ['S','H','D','C']){
 for(const rank of deckRanks){
  const key=suit+'-'+rank;
  const file=path.join(root,'src','assets','cards',key+'.svg');
  const svg=fs.readFileSync(file,'utf8');
  if(!svg.includes('<svg')||!svg.includes('</svg>'))throw Error('Invalid card asset: '+key);
  classicCards[key]='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64');
  const refinedFile=path.join(root,'src','assets','cards-refined',key+'.svg');
  const refined=fs.readFileSync(refinedFile,'utf8');
  if(!refined.includes('<svg')||!refined.includes('</svg>'))throw Error('Invalid refined art: '+key);
  refinedCards[key]='data:image/svg+xml;base64,'+Buffer.from(refined).toString('base64');
 }
}
if(Object.keys(classicCards).length!==52||Object.keys(refinedCards).length!==52)throw Error('Approved or refined deck incomplete');
const deckScript='<script>window.CLASSIC_CARDS='+JSON.stringify(classicCards)+';window.REFINED_CARDS='+JSON.stringify(refinedCards)+'</script>';
html=html.replace('<script type="module" src="app.js"></script>',()=>deckScript+'<script type="module">'+chess+'\n'+app+'</script>');
fs.writeFileSync(path.join(root,'dist/Fattet-L3bet.html'),html);
console.log('Built dist/Fattet-L3bet.html');
