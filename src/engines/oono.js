(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards'):null),colors=['red','yellow','green','blue'],names={red:'أحمر',yellow:'أصفر',green:'أخضر',blue:'أزرق'},labels={skip:'تخطي',reverse:'اعكس',draw2:'+2',wild:'اختار لونًا',draw4:'+4'};
function deck(){let n=0,d=[];for(const color of colors){d.push({id:'u'+n++,color,value:'0'});for(const value of [...Array.from({length:9},(_,i)=>String(i+1)),'skip','reverse','draw2'])for(let i=0;i<2;i++)d.push({id:'u'+n++,color,value});}for(const value of ['wild','draw4'])for(let i=0;i<4;i++)d.push({id:'u'+n++,color:'wild',value});return d;}
function create(o={}){const d=C.shuffle(deck(),o.rand),hands=Array.from({length:4},()=>d.splice(0,7));const top=d.splice(d.findIndex(c=>/^\d$/.test(c.value)),1)[0];return {kind:'oono',variant:o.variant||'oono',phase:'play',turn:0,hands,stock:d,discard:[top],color:top.color,direction:1,debt:0,drawn:null,announced:false,vulnerable:null,moves:0,dry:0,scores:[0,0,0,0]};}
function take(s,p,n){let drawn=[];while(n--){if(!s.stock.length&&s.discard.length>1){const top=s.discard.pop();s.stock=C.shuffle(s.discard);s.discard=[top];}if(!s.stock.length)break;drawn.push(s.stock.pop());}s.hands[p].push(...drawn);return drawn;}
function legal(s,p=s.turn){if(s.phase!=='play'||s.turn!==p)return [];const top=s.discard.at(-1);return s.hands[p].filter(c=>{
 if(c.value==='draw4'&&s.hands[p].some(x=>x.color===s.color))return false;
 if(s.debt)return s.variant==='oono-plus'&&((c.value==='draw2'&&top.value==='draw2')||(c.value==='draw4'&&['draw2','draw4'].includes(top.value)));
 if(s.drawn&&c.id!==s.drawn)return false;
 return c.color==='wild'||c.color===s.color||c.value===top.value;
 }).map(c=>c.id);}
function advance(s,skip=0){s.turn=(s.turn+s.direction*(skip+1)+8)%4;s.drawn=null;s.announced=false;s.moves++;return s;}
function finish(s,p){if(s.debt){take(s,(p+s.direction+4)%4,s.debt);s.debt=0;}s.scores=s.hands.map(h=>h.reduce((n,c)=>n+(/^\d$/.test(c.value)?+c.value:c.color==='wild'?50:20),0));s.phase='over';s.winners=p===null?[]:[p];s.draw=p===null;return s;}
function play(s,p,id,color){if(!legal(s,p).includes(id))throw Error('طابق اللون أو القيمة');const c=s.hands[p].find(c=>c.id===id);if(c.color==='wild'&&!color){s.phase='color';s.pending=id;return s;}if(c.color==='wild'&&!colors.includes(color))throw Error('اختار لونًا صحيحًا');s.vulnerable=null;const wasTwo=s.hands[p].length===2;const announced=s.announced;s.hands[p]=s.hands[p].filter(c=>c.id!==id);s.discard.push(c);s.color=c.color==='wild'?color:c.color;s.dry=0;let skip=0;
 if(c.value==='reverse')s.direction*=-1;if(c.value==='skip')skip=1;
 if(c.value==='draw2'||c.value==='draw4'){s.debt+=c.value==='draw2'?2:4;if(s.variant!=='oono-plus'){take(s,(p+s.direction+4)%4,s.debt);s.debt=0;skip=1;}}
 if(!s.hands[p].length)return finish(s,p);if(wasTwo&&!announced)s.vulnerable=p;return advance(s,skip);
}
function draw(s,p){if(s.phase!=='play'||s.turn!==p||s.drawn)throw Error('ليس وقت السحب');s.vulnerable=null;if(s.debt){take(s,p,s.debt);s.debt=0;return advance(s);}const drawn=take(s,p,1);if(!drawn.length){s.dry++;if(s.dry>=4)return finish(s,null);return advance(s);}s.drawn=drawn[0].id;if(!legal(s,p).length)return advance(s);return s;}
function choices(s,p=s.turn){if(p!==s.turn)return [];if(s.phase==='color')return colors.map(c=>({id:'color:'+c,label:names[c]}));if(s.phase!=='play')return [];const out=[];if(s.vulnerable!==null&&s.vulnerable!==p)out.push({id:'challenge',label:'تحدي أونو · الخصم لم يعلن'});if(s.hands[p].length===2&&!s.announced)out.push({id:'announce',label:'أونو!'});out.push(s.drawn?{id:'pass',label:'احتفظ بالمسحوبة ومرّر'}:{id:'draw',label:s.debt?'اسحب العقوبة · '+s.debt+' أوراق':'اسحب ورقة'});return out;}
function act(s,p,id){if(!choices(s,p).some(x=>x.id===id))throw Error('خيار غير متاح');if(id==='announce'){s.announced=true;return s;}if(id==='challenge'){take(s,s.vulnerable,2);s.vulnerable=null;return s;}if(id==='pass')return advance(s);if(id==='draw')return draw(s,p);const color=id.split(':')[1],pending=s.pending;delete s.pending;s.phase='play';return play(s,p,pending,color);}
function bot(s){const p=s.turn;if(s.phase==='color'){const color=[...colors].sort((a,b)=>s.hands[p].filter(c=>c.color===b).length-s.hands[p].filter(c=>c.color===a).length)[0];return act(s,p,'color:'+color);}if(s.vulnerable!==null&&s.vulnerable!==p)return act(s,p,'challenge');if(s.hands[p].length===2&&!s.announced)return act(s,p,'announce');const ids=legal(s,p);return ids.length?play(s,p,ids[0]):s.drawn?act(s,p,'pass'):draw(s,p);}
const api={create,deck,legal,play,draw,choices,act,bot,colors,names,labels};root.Oono=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
