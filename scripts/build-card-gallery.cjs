'use strict';
/* Exact offline gallery from the real approved/refined Fattet L3bet deck. */
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const suitMap={H:['الكبة','♥'],D:['الديناري','♦'],S:['البستوني','♠'],C:['السنك','♣']};
const ranks=['K','Q','J','A','10','9','8','7','6','5','4','3','2'];
const allKeys=Object.keys(suitMap).flatMap(s=>ranks.map(r=>s+'-'+r));
const data={};
for(const key of allKeys){
 data[key]={};
 for(const [style,folder] of [['base','cards'],['new','cards-refined']]){
  const file=path.join(root,'src/assets',folder,key+'.svg');
  const svg=fs.readFileSync(file,'utf8');
  if(!/<svg[\s>]/.test(svg)||!/<\/svg>/.test(svg))throw Error('Invalid art '+key+' '+style);
  data[key][style]='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64');
 }
}
function card(key){
 const s=key[0],r=key.slice(2);
 const img=(kind,title)=>'<div class="variant '+kind+'"><span>'+title+'</span><img src="'+data[key][kind]+'" alt="'+r+' '+suitMap[s][0]+' '+title+'" draggable="false" loading="lazy"></div>';
 return '<figure class="item"><figcaption>'+r+' '+suitMap[s][1]+'</figcaption><div class="images">'+img('base','المعتمد')+img('new','المحسّن')+'</div></figure>';
}
const css=[
':root{font-family:Tahoma,Arial,sans-serif;color:#f3e9d2;background:#131f1a;direction:rtl}*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 30% 0%,#325242 0%,#17241e 57%,#101915 100%)}',
'main{max-width:1190px;margin:auto;padding:22px clamp(12px,3vw,32px) 50px}h1{font-size:clamp(24px,4vw,38px);margin:8px 0;color:#ffe0a3}h2{font-size:clamp(18px,3vw,27px);margin:28px 0 15px;color:#f8d294}p{line-height:1.8;color:#c5d1c5;margin:8px 0 14px}',
'a{color:#f8cd7f}.nav{display:flex;flex-wrap:wrap;gap:9px;margin:18px 0}.nav a{border:1px solid #b3935c;background:#24372d;border-radius:10px;padding:9px 12px;text-decoration:none}',
'.modes{position:sticky;top:0;z-index:8;padding:12px;display:flex;gap:7px;flex-wrap:wrap;background:#192921ef;border:1px solid #9e865b;border-radius:12px;box-shadow:0 8px 19px #0005;align-items:center}',
'.modes input{accent-color:#d6b26c;width:18px;height:18px}.modes label{padding:8px 12px;border:1px solid #9c8459;border-radius:9px;cursor:pointer;display:flex;gap:7px;align-items:center;font-size:13px}',
'.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}.item{margin:0;padding:12px;background:#253b30;border:1px solid #74684b;border-radius:15px;box-shadow:0 7px 22px #0004}',
'.item figcaption{font-weight:750;font-size:16px;color:#ffdf9c;direction:ltr;text-align:center;padding-bottom:8px}.images{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
'.variant{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:11px;color:#e5d8b8}.variant img{width:100%;max-width:112px;display:block;aspect-ratio:5/7;height:auto;border-radius:6px;box-shadow:0 6px 11px #0008}',
'body:has(#only-base:checked) .variant.new,body:has(#only-new:checked) .variant.base{display:none}body:has(#only-base:checked) .images,body:has(#only-new:checked) .images{grid-template-columns:1fr}body:has(#only-base:checked) .variant img,body:has(#only-new:checked) .variant img{max-width:138px}',
'body:has(#only-base:checked) .grid,body:has(#only-new:checked) .grid{grid-template-columns:repeat(auto-fill,minmax(145px,1fr))}',
'.foot{margin-top:35px;padding-top:20px;border-top:1px solid #95845c;font-size:13px;color:#b9c8bd}',
'@media(max-width:460px){.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.item{padding:8px}.images{gap:4px}.variant img{max-width:85px}.variant{font-size:10px}}'
].join('\n');
const highlights=Object.keys(suitMap).flatMap(s=>['J','Q','K'].map(r=>s+'-'+r));
const html=['<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>فتّة لعبت — معرض أوراق الشدّة</title><style>',css,'</style></head><body><main>',
'<h1>هاي أشكال أوراق الشدّة الموجودة عنا</h1>',
'<p>الصور مأخوذة من ملفات مشروع فتّة لعبت نفسها. اليسار/اليمين يعرضان الشكل المعتمد والمحسّن، وتقدر تكبّر الصورة من المتصفح.</p>',
'<div class="modes" role="group" aria-label="اختر شكل الورق"><label><input type="radio" id="compare" name="mode" checked>مقارنة الشكلين</label><label><input type="radio" id="only-base" name="mode">المعتمد فقط</label><label><input type="radio" id="only-new" name="mode">المحسّن فقط</label></div>',
'<div class="nav"><a href="#faces">الشب والبنت والشايب</a><a href="#complete">المجموعة الكاملة 52 ورقة</a><a href="heritage-ink-20261206.html">جرّبها داخل اللعبة</a></div>',
'<section id="faces"><h2>الشب J والبنت Q والشايب K</h2><div class="grid">',highlights.map(card).join(''),'</div></section>',
'<section id="complete"><h2>جميع أوراق الشدّة — 52 ورقة</h2><div class="grid">',allKeys.map(card).join(''),'</div></section>',
'<p class="foot">الشكل الكلاسيكي المعتمد هو الافتراضي. الشكل المحسّن لا يزال تجريبيًا ولم يُعتمد كبديل. المعرض فقط ولا يغير اللعبة أو نتائجها.</p>',
'</main></body></html>'].join('\n');
const out=path.join(root,'dist','card-gallery.html');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html,'utf8');
if((html.match(/class="item"/g)||[]).length!==64)throw Error('Expected 12 face highlights and 52 cards');
if((html.match(/data:image\/svg\+xml;base64,/g)||[]).length!==128)throw Error('Expected 64 side-by-side comparisons');
console.log('Generated '+Math.round(Buffer.byteLength(html)/1024)+' KB offline comparison gallery with 52 real cards in two designs.');
