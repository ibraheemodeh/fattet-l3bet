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
html=html.replace('<link rel="stylesheet" href="syrian41-owner-five.css">',()=>'<style>'+fs.readFileSync(path.join(root,'src/syrian41-owner-five.css'),'utf8')+'</style>');
html=html.replace('<link rel="stylesheet" href="game01-owner-layout.css">',()=>'<style>'+fs.readFileSync(path.join(root,'src/game01-owner-layout.css'),'utf8')+'</style>');
html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>'+fs.readFileSync(path.join(root,'src',file),'utf8').replace(/<\/script/gi,'<\\/script')+'</script>');
let chess=fs.readFileSync(path.join(root,'src/vendor/chess.mjs'),'utf8').replace(/export\s*\{[^}]*\};?\s*(?:\/\/[^\n]*)?\s*$/,'');
let app=fs.readFileSync(path.join(root,'src/app.js'),'utf8').replace(/^import[^\n]+\n/,'');
html=html.replace('<script type="module" src="app.js"></script>',()=>'<script type="module">'+chess+'\n'+app+'</script>');
fs.writeFileSync(path.join(root,'dist/Fattet-L3bet.html'),html);
console.log('Built dist/Fattet-L3bet.html');
