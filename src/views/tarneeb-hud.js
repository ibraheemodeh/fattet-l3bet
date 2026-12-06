(function(root){
'use strict';
// Game01 HUD only. Cards and escaping are provided by the unchanged app shell.
function render(s,C,esc){
  const phases={bid:'المزايدة',trump:'اختيار الطرنيب',play:'لعب الأوراق',collect:'احتساب اللمة',roundEnd:'نتيجة الجولة',over:'نهاية المباراة'};
  const bid=s.bidder===null?'لم يُحدّد':('طلب '+s.bid+' لمات');
  const suit=s.trump?(C.symbol[s.trump]+' '+C.suitName[s.trump]):'لم يُحدّد';
  const items=[
    ['round','الجولة',s.round],
    ['phase','المرحلة',phases[s.phase]||'طرنيب'],
    ['bid','الطلب',bid],
    ['trump','الطرنيب',suit],
    ['tricks','اللمات',s.tricks[0]+' : '+s.tricks[1]]
  ];
  return `<div class="tarneeb-round-hud" role="group" aria-label="ملخص جولة الطرنيب">${items.map(([key,label,value])=>`<span data-tarneeb-hud="${key}"><small>${label}</small><strong>${esc(value)}</strong></span>`).join('')}</div>`;
}
const api={render};root.TarneebHud=api;
if(typeof module!=='undefined')module.exports=api;
})(globalThis);
