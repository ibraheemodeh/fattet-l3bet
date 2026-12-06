'use strict';
/* Heritage Ink: curated CC0 English-pattern deck re-inking.
 * Produces locally stored, newly color-treated line illustrations from the
 * owner's approved traditional deck, without changing shapes or card layout.
 * The approved originals in src/assets/cards are NEVER modified.
 */
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const source=path.join(root,'src/assets/cards');
const out=path.join(root,'src/assets/cards-refined');
const suits=['S','H','D','C'];
const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const svgRootEnd='</svg>';
const sourceLicense='https://github.com/letele/playing-cards';
function enhance(svg,key){
 if(!/<svg[\s>]/.test(svg)||!svg.includes(svgRootEnd))throw Error('Invalid CC0 SVG '+key);
 const isRed=/^[HD]-/.test(key);
 const isCourt=/-(?:J|Q|K)$/.test(key);
 const ink='#18293A', ruby='#A52039', royalBlue='#2F537C', antiqueGold='#C7A24E', paper='#FFF9EF';
 const recolor={black:ink,red:ruby,white:paper,'#44F':royalBlue,'#FC4':antiqueGold};
 let transformed=svg.replace(/\b(fill|stroke)="(black|red|white|#44F|#FC4)"/g,(_full,attr,color)=>
   attr+'="'+recolor[color]+'"');
 if(!transformed.includes(paper)||(!transformed.includes(ink)&&!transformed.includes(ruby))){
  throw Error('No proper re-inking for '+key);
 }
 // Symmetric micro-engraved border kept outside the portrait and corner pips.
 const border='<g aria-hidden="true" fill="none" pointer-events="none">'
  +'<rect x="-116.3" y="-164.2" width="232.6" height="328.4" rx="10.5" stroke="'+antiqueGold+'" stroke-width="0.65" opacity="0.69"/>'
  +'<path d="M-112 -103v60M112 -103v60M-112 43v60M112 43v60" stroke="'+(isRed?'#BF8E73':'#879CAA')+'" stroke-width="0.48" opacity=".58"/>'
  +(isCourt?'<path d="M-112 0h5m219 0h-5" stroke="'+antiqueGold+'" stroke-width="1.1" opacity=".8"/>':'')
  +'</g>';
 transformed=transformed.replace(/<\/svg>\s*$/,border+svgRootEnd);
 return transformed;
}
function build(){
 fs.mkdirSync(out,{recursive:true});
 let count=0;
 for(const suit of suits)for(const rank of ranks){
  const key=suit+'-'+rank;
  const file=path.join(source,key+'.svg');
  if(!fs.existsSync(file))throw Error('Missing approved default asset '+key);
  const original=fs.readFileSync(file,'utf8');
  const improved=enhance(original,key);
  if(original===improved)throw Error('Refined drawing not different '+key);
  if(!improved.includes('<svg')||!improved.includes('</svg>'))throw Error('Malformed refined SVG '+key);
  if(/<script\b|<foreignObject\b|onload\s*=/i.test(improved))throw Error('Unsafe derived SVG '+key);
  fs.writeFileSync(path.join(out,key+'.svg'),improved);
  count++;
 }
 if(count!==52)throw Error('Missing improved cards');
 fs.writeFileSync(path.join(out,'README.md'),
  '# Heritage Ink — refined English-pattern card faces\n\n'+
  'The 52 classic card-face drawings here are recolored, re-inked and symmetrically detailed derivatives of the approved CC0 deck in ../cards/.\n\n'+
  'Original traditional drawings source: '+sourceLicense+' at pinned commit 865a78eb940c1232e4b21523577c8fca52f694fe, CC0 1.0 Universal. No proprietary Jawaker graphics.\n\n'+
  'The approved default remains unchanged. These new vector drawings are a separate optional variant in the game settings. Both variants are included offline, with no gameplay network requests.\n');
 console.log('Generated '+count+' refined English-pattern card illustrations. Approved source unchanged.');
}
if(require.main===module)build();
module.exports={enhance,build};
