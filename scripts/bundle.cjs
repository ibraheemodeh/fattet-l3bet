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
// A standalone preview must also contain the 12 court portraits (offline).
// The desktop app loads these same local SVGs from src/assets at runtime.
const courtFaces={};
for(const suit of ['H','D','C','S']){
 for(const rank of [11,12,13]){
  const id=suit+rank;
  const svg=fs.readFileSync(path.join(root,'src/assets/classic-courts',id+'.svg'));
  courtFaces[id]='data:image/svg+xml;base64,'+svg.toString('base64');
 }
}
const portraitScript='<script>globalThis.FattetCourtFaces='+JSON.stringify(courtFaces)+'</script>';
let app=fs.readFileSync(path.join(root,'src/app.js'),'utf8').replace(/^import[^\n]+\n/,'');
html=html.replace('<script type="module" src="app.js"></script>',()=>portraitScript+'<script type="module">'+chess+'\n'+app+'</script>');
fs.writeFileSync(path.join(root,'dist/Fattet-L3bet.html'),html);
console.log('Built dist/Fattet-L3bet.html');
