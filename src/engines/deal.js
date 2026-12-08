(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards'):null);
const groups=[['brown','بني',2,1,[1,2]],['sky','سماوي',3,1,[1,2,3]],['pink','وردي',3,2,[1,2,4]],['orange','برتقالي',3,2,[1,3,5]],['red','أحمر',3,3,[2,3,6]],['yellow','أصفر',3,3,[2,4,6]],['green','أخضر',3,4,[2,4,7]],['blue','أزرق',2,4,[3,8]],['rail','محطات',4,2,[1,2,3,4]],['utility','خدمات',2,2,[1,2]]];
const meta=Object.fromEntries(groups.map(g=>[g[0],{name:g[1],need:g[2],value:g[3],rent:g[4]}]));
const actions={no:'لا!',breaker:'استحواذ على مجموعة',sly:'سرقة عقار',swap:'مبادلة إجبارية',debt:'تحصيل دين 5',birthday:'عيد ميلاد · 2 من الجميع',go:'مرور · اسحب ورقتين',double:'ضاعف الإيجار',house:'بيت',hotel:'فندق'};
function deck(){let d=[],n=0;const add=c=>d.push({id:'d'+n++,...c});for(const [value,count] of [[1,6],[2,5],[3,3],[4,3],[5,2],[10,1]])for(let i=0;i<count;i++)add({type:'money',value,label:value+' مليون'});for(const [color,name,count,value] of groups)for(let i=0;i<count;i++)add({type:'property',colors:[color],value,label:'عقار '+name+' '+(i+1)});
 for(const [colors,count] of [[['brown','sky'],1],[['pink','orange'],2],[['red','yellow'],2],[['green','blue'],1],[['rail','green'],1],[['rail','sky'],1],[['rail','utility'],1],[groups.map(g=>g[0]),2]])for(let i=0;i<count;i++)add({type:'property',colors,value:colors.length>2?0:Math.max(...colors.map(c=>meta[c].value)),label:colors.length>2?'عقار متعدد الألوان':'عقار '+colors.map(c=>meta[c].name).join('/')});
 for(const [action,count,value] of [['no',3,4],['breaker',2,5],['sly',3,3],['swap',3,3],['debt',3,3],['birthday',3,2],['go',10,1],['double',2,1],['house',3,3],['hotel',2,4]])for(let i=0;i<count;i++)add({type:'action',action,value,label:actions[action]});
 for(const colors of [['brown','sky'],['pink','orange'],['red','yellow'],['green','blue'],['rail','utility']])for(let i=0;i<2;i++)add({type:'rent',colors,value:1,label:'إيجار '+colors.map(c=>meta[c].name).join('/')});for(let i=0;i<3;i++)add({type:'rent',colors:groups.map(g=>g[0]),value:3,label:'إيجار أي لون · لاعب واحد'});return d;
}
function create(o={}){const stock=C.shuffle(deck().map(c=>o.variant==='bank'?{...c,label:c.action==='house'?'كشك':c.action==='hotel'?'قهوة':c.label}:c),o.rand);const variant=o.variant||'monopo-deal';
 const dealer=['monopo-deal','bank'].includes(variant)?Math.floor((o.rand||Math.random)()*4):null;
 const first=dealer!==null?(dealer+1)%4:o.variant==='saudi-deal'&&o.randomFirst!==false?Math.floor((o.rand||Math.random)()*4):0;return {kind:'deal',variant,...(dealer===null?{}:{dealer}),phase:'draw',turn:first,actor:first,hands:Array.from({length:4},()=>stock.splice(0,5)),stock,discard:[],banks:[[],[],[],[]],plots:Array.from({length:4},()=>Object.fromEntries(groups.map(g=>[g[0],[]]))),buildings:Array.from({length:4},()=>Object.fromEntries(groups.map(g=>[g[0],[]]))),left:3,scores:[0,0,0,0],moves:0};}
function full(s,p,color){return s.plots[p][color].length>=meta[color].need;}
function complete(s,p){return groups.filter(g=>full(s,p,g[0])).length;}
function draw(s,p,n){while(n--){if(!s.stock.length&&s.discard.length){s.stock=C.shuffle(s.discard);s.discard=[];}if(!s.stock.length)break;s.hands[p].push(s.stock.pop());}}
function assets(s,p){return [...s.banks[p].map(c=>({area:'bank',c})),...groups.flatMap(g=>s.plots[p][g[0]].filter(c=>c.value>0).map(c=>({area:g[0],c})))];}
function rent(s,p,color){const count=s.plots[p][color].length;if(!count||s.plots[p][color].every(c=>c.colors.length>1))return 0;return meta[color].rent[Math.min(count,meta[color].need)-1]+s.buildings[p][color].reduce((n,c)=>n+(c.action==='house'?3:4),0);}
function check(s){
 s.scores=[0,1,2,3].map(p=>complete(s,p));
 // Saudi Deal can complete the THIRD land set for a non-acting participant:
 // e.g. the active player swaps a property INTO the other participant's set.
 // The published win rule applies to *any player*, not just the actor.
 // Preserve the legacy Monopo Deal winner policy; if a single atomic action
 // somehow completes both seats, prefer the initiating player.
 const seats=s.variant==='saudi-deal'
  ?[s.actor,...[0,1,2,3].filter(p=>p!==s.actor)]
  :[s.actor];
 const winner=seats.find(p=>s.scores[p]>=3);
 if(winner!==undefined){s.phase='over';s.turn=winner;s.winners=[winner];}
 return s;
}
function choices(s,p=s.turn){if(p!==s.turn)return [];const out=[];
 if(s.phase==='draw')return [{id:'draw',label:'اسحب '+(s.hands[p].length?2:5)+' أوراق وابدأ دورك'}];
 if(s.phase==='respond'){out.push({id:'accept',label:s.pending.cancelled?'اقبل إلغاء الطلب':'اقبل الطلب'});s.hands[p].filter(c=>c.action==='no').forEach(c=>out.push({id:'no:'+c.id,label:'لا! · '+(s.pending.cancelled?'ارفض الإلغاء':'ألغِ الطلب')}));return out;}
 if(s.phase==='placePayment'){
  const payment=s.pending.property;
  const card=s.plots[s.pending.target][payment.area].find(c=>c.id===payment.id);
  return card.colors.map(color=>({id:'place:'+color,label:'ضع '+card.label+' في المجموعة '+meta[color].name}));
 }
 if(s.phase==='pay'){if(s.pending.remaining<=0||!assets(s,p).length)return [{id:'settle',label:s.pending.remaining<=0?'تم الدفع':'لا أملك أصولًا إضافية'}];return assets(s,p).map(({area,c})=>({id:`pay:${area}:${c.id}`,label:'ادفع '+c.label+' · '+c.value+' مليون'}));}
 if(s.phase==='discard')return s.hands[p].map(c=>({id:'discard:'+c.id,label:'تخلّص من '+c.label}));
 if(s.phase!=='action')return [];
 out.push({id:'end',label:'أنه دورك'});
 for(const color of Object.keys(meta))for(const c of s.plots[p][color])if(c.colors.length>1&&!s.buildings[p][color].length)for(const to of c.colors)if(to!==color&&!full(s,p,to))out.push({id:`move:${color}:${c.id}:${to}`,label:'انقل '+c.label+' إلى '+meta[to].name+' · مجاني'});
 if(!s.left)return out;
 for(const c of s.hands[p]){
  if(c.type!=='property')out.push({id:'bank:'+c.id,label:'أودع '+c.label+' · '+c.value+' مليون'});
  if(c.type==='property'){for(const color of c.colors)if(!full(s,p,color))out.push({id:`property:${c.id}:${color}`,label:'ضع '+c.label+' في '+meta[color].name});continue;}
  if(c.action==='go')out.push({id:'go:'+c.id,label:'مرور · اسحب ورقتين'});
  if(['house','hotel'].includes(c.action))for(const [color] of groups)if(full(s,p,color)&&!['rail','utility'].includes(color)&&!s.buildings[p][color].some(x=>x.action===c.action)&&(c.action==='house'||s.buildings[p][color].some(x=>x.action==='house')))out.push({id:`build:${c.id}:${color}`,label:'ابنِ '+c.label+' على '+meta[color].name});
  if(c.action==='birthday')out.push({id:'birthday:'+c.id,label:c.label});
  for(let target=0;target<4;target++)if(target!==p){
   if(c.action==='debt')out.push({id:`debt:${c.id}:${target}`,label:'حصّل 5 من اللاعب '+(target+1)});
   if(c.action==='breaker')for(const [color] of groups)if(full(s,target,color))out.push({id:`breaker:${c.id}:${target}:${color}`,label:'استحوذ على '+meta[color].name+' للاعب '+(target+1)});
   if(['sly','swap'].includes(c.action))for(const [color] of groups)if(!full(s,target,color))for(const prop of s.plots[target][color]){
    if(c.action==='sly')out.push({id:`sly:${c.id}:${target}:${color}:${prop.id}`,label:'اسرق '+prop.label+' من اللاعب '+(target+1)});
    else for(const [ownColor] of groups)if(!full(s,p,ownColor))for(const own of s.plots[p][ownColor])out.push({id:`swap:${c.id}:${target}:${color}:${prop.id}:${ownColor}:${own.id}`,label:'بادل '+own.label+' مقابل '+prop.label+' للاعب '+(target+1)});
   }
  }
  if(c.type==='rent')for(const color of c.colors){const amount=rent(s,p,color);if(!amount)continue;const doubles=s.hands[p].filter(x=>x.action==='double');for(let k=0;k<=Math.min(2,doubles.length,s.left-1);k++){const targets=c.colors.length>2?[0,1,2,3].filter(t=>t!==p):['all'];for(const target of targets)out.push({id:`rent:${c.id}:${target}:${color}:${k}`,label:`إيجار ${meta[color].name} · ${amount*2**k} من ${target==='all'?'الجميع':'اللاعب '+(+target+1)}${k?' · '+(k+1)+' حركات':''}`});}}
 }return out;
}
function removeHand(s,p,id,discard=true){const i=s.hands[p].findIndex(c=>c.id===id);if(i<0)throw Error('بطاقة غير موجودة');const c=s.hands[p].splice(i,1)[0];if(discard)s.discard.push(c);return c;}
function request(s,effect,targets){s.pending={...effect,targets:[...targets],target:targets[0],cancelled:false};s.turn=targets[0];s.phase='respond';return s;}
function finishRequest(s){const pending=s.pending;pending.targets.shift();if(pending.targets.length){pending.target=pending.targets[0];pending.cancelled=false;s.turn=pending.target;s.phase='respond';return s;}delete s.pending;s.turn=s.actor;s.phase='action';return check(s);}
function moveProperty(s,from,to,color,id,destination=color){const i=s.plots[from][color].findIndex(c=>c.id===id);if(i<0)throw Error('العقار غير موجود');s.plots[to][destination].push(s.plots[from][color].splice(i,1)[0]);if(!full(s,from,color)&&s.buildings[from][color].length){s.banks[from].push(...s.buildings[from][color]);s.buildings[from][color]=[];}}
function resolve(s){const e=s.pending,p=s.actor,t=e.target;if(e.cancelled)return finishRequest(s);if(e.type==='pay'){s.phase='pay';s.turn=t;e.remaining=e.amount;return s;}if(e.type==='breaker'){s.plots[p][e.color].push(...s.plots[t][e.color]);s.plots[t][e.color]=[];s.buildings[p][e.color].push(...s.buildings[t][e.color]);s.buildings[t][e.color]=[];}
 if(e.type==='sly'||e.type==='swap')moveProperty(s,t,p,e.color,e.property);
 if(e.type==='swap')moveProperty(s,p,t,e.ownColor,e.ownProperty);
 return finishRequest(s);
}
function act(s,p,id){if(!choices(s,p).some(x=>x.id===id))throw Error('الحركة غير متاحة');const [type,a,b,c,d,e,f]=id.split(':');
 if(s.phase==='draw'){draw(s,p,s.hands[p].length?2:5);s.actor=p;s.left=3;s.phase='action';return check(s);}
 if(s.phase==='respond'){if(type==='no'){removeHand(s,p,a);s.pending.cancelled=!s.pending.cancelled;s.turn=p===s.actor?s.pending.target:s.actor;return s;}return resolve(s);}
 if(s.phase==='placePayment'){
  const {area,id:cardId}=s.pending.property;
  moveProperty(s,s.pending.target,p,area,cardId,a);
  delete s.pending.property;
  s.turn=s.pending.target;
  s.phase='pay';
  return check(s);
 }
 if(s.phase==='pay'){if(type==='settle')return finishRequest(s);const area=a,card=assets(s,p).find(x=>x.area===area&&x.c.id===b).c;if(area==='bank'){s.banks[p]=s.banks[p].filter(c=>c.id!==b);s.banks[s.actor].push(card);}else if(s.variant==='saudi-deal'&&card.colors.length===2){
  s.pending.property={area,id:card.id};
  s.pending.remaining-=card.value;
  s.turn=s.actor;
  s.phase='placePayment';
  return s;
 }else moveProperty(s,p,s.actor,area,b);s.pending.remaining-=card.value;return check(s);}
 if(s.phase==='discard'){removeHand(s,p,a);if(s.hands[p].length<=7)return nextTurn(s);return s;}
 if(type==='end'){if(s.hands[p].length>7){s.phase='discard';return s;}return nextTurn(s);}
 if(type==='move'){const i=s.plots[p][a].findIndex(x=>x.id===b);s.plots[p][c].push(s.plots[p][a].splice(i,1)[0]);return check(s);}
 s.left--;s.moves++;
 if(type==='bank'){s.banks[p].push(removeHand(s,p,a,false));return s;}
 if(type==='property'){s.plots[p][b].push(removeHand(s,p,a,false));return check(s);}
 if(type==='build'){s.buildings[p][b].push(removeHand(s,p,a,false));return s;}
 removeHand(s,p,a);
 if(type==='go'){draw(s,p,2);return s;}
 if(type==='birthday')return request(s,{type:'pay',amount:2},[0,1,2,3].filter(t=>t!==p));
 if(type==='debt')return request(s,{type:'pay',amount:5},[+b]);
 if(type==='rent'){const k=+d;for(let i=0;i<k;i++){removeHand(s,p,s.hands[p].find(c=>c.action==='double').id);s.left--;}return request(s,{type:'pay',amount:rent(s,p,c)*2**k},b==='all'?[0,1,2,3].filter(t=>t!==p):[+b]);}
 return request(s,{type,color:c,property:d,ownColor:e,ownProperty:f},[+b]);
}
function nextTurn(s){s.turn=(s.actor+1)%4;s.actor=s.turn;s.phase='draw';
 if(s.variant==='monopo-deal'&&complete(s,s.actor)>=3)return check(s);
 if(!s.stock.length&&!s.discard.length&&s.hands.every(h=>!h.length)){s.phase='over';s.draw=true;s.winners=[];}return s;}
function bot(s){const opts=choices(s),p=s.turn;if(!opts.length)throw Error('لا توجد حركة');if(s.phase==='placePayment'){
  const progress=option=>{
   const color=option.id.split(':')[1];
   return full(s,p,color)?-1:(s.plots[p][color].length+1)/meta[color].need;
  };
  return act(s,p,opts.reduce((best,next)=>progress(next)>progress(best)?next:best).id);
 }if(s.phase==='respond')return act(s,p,opts.find(x=>x.id.startsWith('no:'))?.id||'accept');if(s.phase==='pay'){const payments=opts.filter(x=>x.id.startsWith('pay:')).sort((a,b)=>Number(!a.id.startsWith('pay:bank:'))-Number(!b.id.startsWith('pay:bank:')));return act(s,p,payments[0]?.id||opts[0].id);}if(s.phase==='discard')return act(s,p,opts[0].id);if(s.phase==='draw')return act(s,p,'draw');
 const property=opts.filter(x=>x.id.startsWith('property:')).sort((a,b)=>{const ca=a.id.split(':')[2],cb=b.id.split(':')[2];return s.plots[p][cb].length/meta[cb].need-s.plots[p][ca].length/meta[ca].need;});const priority=['breaker:','property:','sly:','swap:','go:','build:','rent:','debt:','birthday:','bank:'];for(const prefix of priority){const choice=prefix==='property:'?property[0]:opts.find(x=>x.id.startsWith(prefix));if(choice)return act(s,p,choice.id);}return act(s,p,'end');}
const api={create,deck,groups,meta,actions,choices,act,bot,full,complete,assets,rent};root.PropertyDeal=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
