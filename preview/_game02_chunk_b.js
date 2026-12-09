/* SOURCE src/engines/rummy.js */
(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards'):null);
const ranks=[14,2,3,4,5,6,7,8,9,10,11,12,13];
function wild(s,c){return c.joker||s.variant==='banakil'&&c.r===2;}
function points(s,c){return s.variant==='banakil'?(c.joker?4:c.r===2?2:c.r>=7?.5*2:.5):c.joker?15:c.r===14?11:Math.min(10,c.r);}
function analyze(s,cards){
 if(cards.length<3||new Set(cards.map(c=>c.id)).size!==cards.length)return null;const w=cards.filter(c=>wild(s,c)),n=cards.filter(c=>!wild(s,c));if(!n.length)return null;
 if(s.variant==='banakil'&&(cards.filter(c=>c.joker).length>1||cards.filter(c=>!c.joker&&c.r===2).length>1))return null;
 if(cards.length<=4&&n.every(c=>c.r===n[0].r)&&new Set(n.map(c=>c.s)).size===n.length&&(s.variant!=='banakil'||[3,14].includes(n[0].r))){const missing=C.suits.filter(su=>!n.some(c=>c.s===su));const assigned=[...n.map(c=>({id:c.id,s:c.s,r:c.r})),...w.map((c,i)=>({id:c.id,s:missing[i],r:n[0].r}))];return {type:'set',assigned,value:s.variant==='banakil'?cards.reduce((v,c)=>v+points(s,c),0):assigned.reduce((v,c)=>v+(c.r===14?11:Math.min(10,c.r)),0)};}
 if(!n.every(c=>c.s===n[0].s))return null;
 for(const order of [ranks,[2,3,4,5,6,7,8,9,10,11,12,13,14]])for(let start=0;start+cards.length<=order.length;start++){
  const run=order.slice(start,start+cards.length);if(n.some(c=>!run.includes(c.r))||new Set(n.map(c=>c.r)).size!==n.length)continue;const missing=run.filter(r=>!n.some(c=>c.r===r));if(missing.length!==w.length)continue;
  const assigned=run.map(r=>{const c=n.find(c=>c.r===r)||w[missing.indexOf(r)];return {id:c.id,r,s:n[0].s};});return {type:'run',assigned,value:s.variant==='banakil'?cards.reduce((v,c)=>v+points(s,c),0):assigned.reduce((v,c)=>v+(c.r===14?(s.variant.includes('saudi')&&order[0]===14?1:11):Math.min(10,c.r)),0)};
 }return null;
}
function concanShape(s,parts){
 if(s.variant!=='concan'||!Array.isArray(parts)||parts.length!==2||parts.some(p=>!Array.isArray(p)))return false;
 const all=parts.flat();if(all.length!==14||all.some(c=>!c||!c.id)||new Set(all.map(c=>c.id)).size!==14)return false;
 for(const [long,short] of [parts,[parts[1],parts[0]]]){
  if(!((long.length===10&&short.length===4)||(long.length===11&&short.length===3)))continue;
  const first=analyze(s,long),second=analyze(s,short);
  if(first?.type==='run'&&second&&(short.length!==4||short.filter(c=>wild(s,c)).length<=1))return true;
 }return false;
}
// A final-round Concan commitment may only be opened with the exact 14-card
// structure: a 10/11-card run plus a disjoint 4/3-card group. Ordinary
// 51/71-point opening packs are not valid after the commitment.
function committedConcanOpening(s,hand){
 if(s.variant!=='concan'||hand.length<15)return null;
 const candidates=groups(s,hand),byId=new Map(hand.map(c=>[c.id,c]));
 for(const long of candidates){
  if(long.type!=='run'||(long.ids.length!==10&&long.ids.length!==11))continue;
  const occupied=new Set(long.ids);
  for(const short of candidates){
   if(long.ids.length+short.ids.length!==14||short.ids.some(id=>occupied.has(id)))continue;
   const packs=[long,short].map(g=>g.ids.map(id=>byId.get(id)));
   if(concanShape(s,packs))return [long.ids,short.ids];
  }
 }
 return null;
}
function legacyBanakilGroups(s,hand){const out=[],seen=new Set(),w=hand.filter(c=>wild(s,c));function add(cards){if(cards.length<3)return;const id=cards.map(c=>c.id).sort().join(',');if(seen.has(id))return;const model=analyze(s,cards);if(model){seen.add(id);out.push({ids:cards.map(c=>c.id),...model});}}
 for(let r=2;r<=14;r++){let natural=C.suits.map(su=>hand.find(c=>!wild(s,c)&&c.r===r&&c.s===su)).filter(Boolean);for(let mask=1;mask<1<<natural.length;mask++){const a=natural.filter((_,i)=>mask&(1<<i));for(let j=0;j<=Math.min(w.length,4-a.length);j++)add([...a,...w.slice(0,j)]);}}
 for(const su of C.suits)for(const order of [ranks,[2,3,4,5,6,7,8,9,10,11,12,13,14]])for(let i=0;i<order.length;i++){let a=[],wi=0;for(let j=i;j<order.length;j++){const c=hand.find(c=>!wild(s,c)&&c.s===su&&c.r===order[j])||w[wi++];if(!c)break;a.push(c);if(a.length>=3)add([...a]);}}
 return out.sort((a,b)=>b.ids.length-a.ids.length||b.value-a.value);
}
function groups(s,hand){
 if(s.variant==='banakil'){
  const natural=hand.filter(c=>!wild(s,c)),twos=hand.filter(c=>!c.joker&&c.r===2),jokers=hand.filter(c=>c.joker),seen=new Set(),out=[];
  for(const two of [null,...twos])for(const joker of [null,...jokers])for(const g of legacyBanakilGroups(s,[...natural,...[two,joker].filter(Boolean)])){
   const key=[...g.ids].sort().join(',');if(!seen.has(key)){seen.add(key);out.push(g);}
  }
  return out.sort((a,b)=>b.ids.length-a.ids.length||b.value-a.value);
 }
 const out=[],seen=new Set(),wildcards=hand.filter(c=>wild(s,c));
 function add(cards){if(cards.length<3)return;const id=cards.map(c=>c.id).sort().join(',');if(seen.has(id))return;const model=analyze(s,cards);if(model){seen.add(id);out.push({ids:cards.map(c=>c.id),...model});}}
 // A double deck can contain two natural copies of the same card. Explore each
 // physical card and wildcard choice so separate melds can use different copies.
 for(let rank=2;rank<=14;rank++){
  const bySuit=C.suits.map(su=>hand.filter(c=>!wild(s,c)&&c.r===rank&&c.s===su));
  function sets(i,cards){if(i===bySuit.length){function fill(from,current){add(current);if(current.length===4)return;for(let j=from;j<wildcards.length;j++)fill(j+1,[...current,wildcards[j]]);}fill(0,cards);return;}sets(i+1,cards);for(const c of bySuit[i])sets(i+1,[...cards,c]);}
  sets(0,[]);
 }
 for(const su of C.suits)for(const order of [ranks,[2,3,4,5,6,7,8,9,10,11,12,13,14]])for(let start=0;start<order.length;start++){
  function runs(pos,cards,lastWild){
   if(cards.length>=3)add(cards);if(pos>=order.length)return;
   const candidates=hand.filter(c=>!wild(s,c)&&c.s===su&&c.r===order[pos]);
   for(const c of candidates)runs(pos+1,[...cards,c],lastWild);
   for(let j=lastWild+1;j<wildcards.length;j++)runs(pos+1,[...cards,wildcards[j]],j);
  }
  runs(start,[],-1);
 }
 return out.sort((a,b)=>b.ids.length-a.ids.length||b.value-a.value);
}
function create(o={}){const variant=o.variant||'hand';const openingThreshold=variant==='concan'?(o.openingThreshold??51):51;if(![51,71].includes(openingThreshold))throw Error('حد افتتاح الكونكان يجب أن يكون ٥١ أو ٧١');const individual=['concan','hand','hand-saudi'].includes(variant);const players=variant==='banakil'?(o.players??4):individual?(o.players??4):4;if(!Number.isInteger(players)||players<2||players>5)throw Error('عدد اللاعبين الفردي يجب أن يكون بين ٢ و٥');if(variant==='banakil'&&![2,4].includes(players))throw Error('البناكل تتطلب لاعبين فردياً أو أربعة شراكة');const partner=variant.includes('partner')||variant==='banakil'&&players===4||variant==='concan'&&o.partner===true;if(variant==='concan'&&partner&&players!==4)throw Error('كونكان شراكة يتطلب أربعة لاعبين');return deal({kind:'rummy',variant,partner,openingThreshold,players,scores:Array(players).fill(0),history:[],dealer:players-1,round:0},o.rand);}
function deal(s,rand){const deck=C.shuffle([0,1].flatMap(i=>C.deck().map(c=>({...c,id:i+'-'+c.id}))).concat([{id:'RJ0',s:'R',r:16,joker:true},{id:'RJ1',s:'B',r:15,joker:true}]),rand),n=s.variant==='banakil'?18:14;s.hands=Array.from({length:s.players??4},()=>C.sort(deck.splice(0,n)));s.turn=(s.dealer+1)%s.hands.length;s.hands[s.turn].push(deck.shift());s.stock=deck;s.discard=[];s.melds=[];s.pending=[];s.opened=Array(s.hands.length).fill(false);s.openedTurn=Array(s.hands.length).fill(null);s.added=Array(s.hands.length).fill(false);s.concanDeclared=Array(s.hands.length).fill(false);s.threshold=s.variant==='concan'?(s.openingThreshold??51):51;s.phase='discardFirst';s.mustMeld=false;s.fireCardId=null;s.melded=false;s.stockRecycles=0;s.saudiFirstTeam=null;s.saudiFirstTeamBest=0;s.round++;s.turnNumber=0;return s;}
function thresholdFor(s,p){
 if(s.variant!=='hand-saudi-partner')return s.threshold;
 if(s.saudiFirstTeam===null||s.saudiFirstTeam===undefined||p%2===s.saudiFirstTeam)return 51;
 return Math.max(51,(s.saudiFirstTeamBest||0)+1);
}
function opening(s,p,hand=s.hands[p]){const cand=groups(s,hand),min=s.variant==='banakil'?0:thresholdFor(s,p),seen=new Set();let found=null;
 function visit(start,used,list,value){if(list.length&&value>=min&&(s.variant==='banakil'?hand.length-used.size!==2:used.size<hand.length)&&(s.variant!=='concan'||list.some(ids=>cand.some(g=>g.ids===ids&&g.type==='run')))){found=list;return true;}const key=[...used].sort().join(',');if(seen.has(key))return false;seen.add(key);for(let i=start;i<cand.length;i++){const g=cand[i];if(g.ids.some(id=>used.has(id))||s.variant!=='banakil'&&used.size+g.ids.length>=hand.length)continue;if(visit(i+1,new Set([...used,...g.ids]),[...list,g.ids],value+g.value))return true;}return false;}
 visit(0,new Set(),[],0);return found;
}
function draw(s,p,from,rand){if(s.phase!=='draw'||s.turn!==p)throw Error('ليس وقت السحب');if(from!=='stock'&&from!=='discard')throw Error('مصدر السحب غير صالح');if(from==='discard'){
  const c=s.discard.at(-1);if(!c)throw Error('النار فارغة');const h=[...s.hands[p],c],declared=s.variant==='concan'&&s.concanDeclared?.[p];if(s.variant!=='banakil'&&!declared&&(s.variant==='concan'?!s.opened[p]?!opening(s,p,h)?.some(ids=>ids.includes(c.id)):!groups(s,h).some(g=>g.ids.includes(c.id)&&g.ids.length<h.length):!s.opened[p]?!opening(s,p,h):!groups(s,h).some(g=>g.ids.length<h.length)))throw Error('السحب من النار يتطلب تنزيل مجموعة');s.hands[p].push(s.discard.pop());s.mustMeld=s.variant!=='banakil'&&!declared;s.fireCardId=s.variant==='concan'&&!declared?c.id:null;
 }else{
  if(!s.stock.length&&s.discard.length>1){// Jawaker's published Hand rules do not define stock-recycle deadlock resolution.
  // Local-only safety fallback for all Rummy variants: after 3 complete recycles,
  // end an unresolved round with zero delta rather than loop indefinitely. NOT official scoring.
  if((s.stockRecycles||0)>=3)return finish(s,null);const top=s.discard.pop();s.stock=C.shuffle(s.discard,rand);s.discard=[top];s.stockRecycles=(s.stockRecycles||0)+1;}
  if(!s.stock.length)return finish(s,null);
  s.hands[p].push(s.stock.pop());s.mustMeld=false;s.fireCardId=null;
 }s.phase='meld';s.melded=false;s.pending=[];C.sort(s.hands[p]);return s;
}
function stage(s,p,ids){if(s.phase!=='meld'||s.turn!==p||ids.length>s.hands[p].length||s.variant!=='banakil'&&ids.length===s.hands[p].length||new Set(ids).size!==ids.length)throw Error('اترك ورقة لإنهاء الدور');const cards=ids.map(id=>s.hands[p].find(c=>c.id===id));if(cards.some(c=>!c))throw Error('أوراق ليست من يدك');const model=analyze(s,cards);if(!model)throw Error('المجموعة غير صحيحة');s.hands[p]=s.hands[p].filter(c=>!ids.includes(c.id));const group={owner:p,cards,model};if(s.opened[p]){s.melds.push(group);if(!s.fireCardId||ids.includes(s.fireCardId))s.melded=true;if(s.variant==='banakil'&&!s.hands[p].length)return finish(s,p);}else s.pending.push(group);return s;}
function commit(s,p){if(s.phase!=='meld'||s.turn!==p||!s.pending.length)throw Error('لا توجد مجموعات للتنزيل');const v=s.pending.reduce((n,g)=>n+g.model.value,0);if(s.variant!=='banakil'&&v<thresholdFor(s,p))throw Error('التنزيل الأول يحتاج '+thresholdFor(s,p)+' نقطة');if(s.variant==='concan'&&!s.pending.some(g=>g.model.type==='run'))throw Error('افتتاح الكونكان يحتاج تسلسلًا واحدًا على الأقل');if(s.variant==='concan'&&s.fireCardId&&!s.pending.some(g=>g.cards.some(c=>c.id===s.fireCardId)))throw Error('ورقة النار يجب أن تدخل في مجموعة الافتتاح');if(s.variant==='concan'&&s.concanDeclared?.[p]&&!concanShape(s,s.pending.map(g=>g.cards)))throw Error('يجب تجميع الكونكان قبل التنزيل');s.melds.push(...s.pending);s.pending=[];s.opened[p]=true;s.openedTurn[p]=s.turnNumber;s.melded=true;if(s.variant==='hand-saudi-partner'){
 if(s.saudiFirstTeam===null||s.saudiFirstTeam===undefined)s.saudiFirstTeam=p%2;
 if(p%2===s.saudiFirstTeam)s.saudiFirstTeamBest=Math.max(s.saudiFirstTeamBest||0,v);
 }else if(s.variant.includes('saudi'))s.threshold=Math.max(s.threshold,v+1);
 if(s.variant==='banakil'&&!s.hands[p].length)return finish(s,p);
 return s;}
function cancel(s,p){if(s.turn!==p||s.phase!=='meld')throw Error('ليس دورك');s.hands[p].push(...s.pending.flatMap(g=>g.cards));C.sort(s.hands[p]);s.pending=[];return s;}
function extension(s,p,index,ids){if(s.phase!=='meld'||s.turn!==p||!s.opened[p]||s.pending.length)throw Error('نزّل مجموعاتك أولًا');const group=s.melds[index];if(!group||s.variant==='banakil'&&group.owner%2!==p%2)throw Error('لا يمكنك التركيب هنا');const cards=ids.map(id=>s.hands[p].find(c=>c.id===id));if(cards.some(c=>!c)||new Set(ids).size!==ids.length||!ids.length||ids.length>s.hands[p].length||s.variant!=='banakil'&&ids.length===s.hands[p].length)throw Error('اترك ورقة للرمي');const model=analyze(s,[...group.cards,...cards]);if(!model)throw Error('التركيب غير صحيح');group.cards.push(...cards);group.model=model;s.hands[p]=s.hands[p].filter(c=>!ids.includes(c.id));s.added[p]=true;if(s.fireCardId&&ids.includes(s.fireCardId))s.melded=true;if(s.variant==='banakil'&&!s.hands[p].length)return finish(s,p);return s;}
function replace(s,p,index,jokerId,ids){if(s.phase!=='meld'||s.turn!==p||!s.opened[p])throw Error('نزّل أولًا');const g=s.melds[index];if(!g||s.variant==='banakil'&&g.owner%2!==p%2)throw Error('مجموعة غير متاحة');const joker=g.cards.find(c=>c.id===jokerId&&wild(s,c));if(!joker)throw Error('لا يوجد جوكر');if(s.variant==='banakil'&&!joker.joker)throw Error('لا يمكن استبدال البنكل بورقة أخرى');const assigned=g.model.assigned.find(c=>c.id===jokerId),cards=ids.map(id=>s.hands[p].find(c=>c.id===id));if(cards.some(c=>!c||wild(s,c))||new Set(ids).size!==ids.length)throw Error('أوراق غير صالحة');let valid=cards.length===1&&cards[0].s===assigned.s&&cards[0].r===assigned.r;
 if(g.model.type==='set'&&g.cards.filter(c=>!wild(s,c)).length===2&&s.variant!=='banakil')valid=cards.length===2&&cards.every(c=>c.r===assigned.r)&&new Set([...g.cards.filter(c=>!wild(s,c)).map(c=>c.s),...cards.map(c=>c.s)]).size===4;
 if(!valid)throw Error('أكمل الأوراق المطلوبة لاستبدال الجوكر');const newCards=[...g.cards.filter(c=>c.id!==jokerId),...cards],model=analyze(s,newCards);if(!model)throw Error('استبدال غير صالح');g.cards=newCards;g.model=model;s.hands[p]=s.hands[p].filter(c=>!ids.includes(c.id));s.hands[p].push(joker);s.added[p]=true;if(s.fireCardId&&ids.includes(s.fireCardId))s.melded=true;return s;
}
function discard(s,p,id){if(!['meld','discardFirst'].includes(s.phase)||s.turn!==p||s.pending.length||s.mustMeld&&!s.melded)throw Error('أكمل التنزيل قبل الرمي');const i=s.hands[p].findIndex(c=>c.id===id);if(i<0)throw Error('ليست ورقتك');s.discard.push(s.hands[p].splice(i,1)[0]);if(!s.hands[p].length)return finish(s,p);s.turn=(p+1)%s.hands.length;s.turnNumber++;s.phase='draw';s.mustMeld=false;s.fireCardId=null;s.melded=false;return s;}
function finish(s,winner){let delta=Array(s.hands.length).fill(0),concan=false;if(winner===null&&s.variant==='concan')delta=s.hands.map((h,p)=>s.opened[p]?h.reduce((v,c)=>v+points(s,c),0):100);if(winner!==null){const hand=s.openedTurn[winner]===s.turnNumber&&!s.added[winner];concan=s.variant==='concan'&&hand&&concanShape(s,s.melds.filter(g=>g.owner===winner).map(g=>g.cards));
 if(s.variant==='banakil'){
  if(hand){const opposingOpened=s.opened.some((x,p)=>p%2!==winner%2&&x);delta[winner]=opposingOpened?51:102;}
  else{delta=s.scores.map((_,p)=>s.melds.filter(g=>g.owner===p).flatMap(g=>g.cards).reduce((v,c)=>v+points(s,c),0)-s.hands[p].reduce((v,c)=>v+points(s,c),0));delta[winner]+=20;}
 }else{delta=s.hands.map((h,p)=>p===winner?-30:s.partner&&p%2===winner%2?0:(s.opened[p]?h.reduce((v,c)=>v+points(s,c),0):100));if(hand)delta=delta.map(v=>v*2);if(concan&&s.round<5)delta=delta.map((v,p)=>p===winner?-60:s.partner&&p%2===winner%2?0:200);}
 }s.scores=s.scores.map((v,p)=>v+delta[p]);s.history.push({round:s.round,delta,winner,concan,scores:[...s.scores]});const teamScores=s.partner?[s.scores[0]+s.scores[2],s.scores[1]+s.scores[3]]:s.scores;s.phase=s.variant==='banakil'?Math.max(...teamScores)>=(s.partner?222:150)?'over':'roundEnd':s.round>=5?'over':'roundEnd';if(s.phase==='over'){if(concan&&s.round===5&&s.concanDeclared?.[winner]){s.winners=s.partner?[winner%2,winner%2+2]:[winner];s.draw=false;}else{const scores=s.partner?teamScores:s.scores,v=s.variant==='banakil'?Math.max(...scores):Math.min(...scores);s.winners=Array.from({length:s.hands.length},(_,p)=>p).filter(p=>scores[s.partner?p%2:p]===v);s.draw=s.winners.length===s.hands.length;}}return s;}
function next(s,rand){if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');s.dealer=(s.dealer+1)%s.hands.length;return deal(s,rand);}
function choices(s,p=s.turn){if(p!==s.turn)return [];const out=[],declared=s.variant==='concan'&&s.concanDeclared?.[p];if(s.variant==='concan'&&s.round===5&&!s.opened[p]&&!declared&&['draw','discardFirst'].includes(s.phase))out.push({id:'declare-concan',label:'أطلب تجميع الكونكان'});if(s.phase==='draw'){out.push({id:'draw:stock',label:'اسحب من الكومة'});const c=s.discard.at(-1);if(c&&(s.variant==='banakil'||declared||(s.variant==='concan'?(s.opened[p]?groups(s,[...s.hands[p],c]).some(g=>g.ids.includes(c.id)&&g.ids.length<s.hands[p].length+1):opening(s,p,[...s.hands[p],c])?.some(ids=>ids.includes(c.id))):(s.opened[p]?groups(s,[...s.hands[p],c]).some(g=>g.ids.length<s.hands[p].length+1):opening(s,p,[...s.hands[p],c])))))out.push({id:'draw:discard',label:s.variant==='banakil'?'خذ من النار':declared?'خذ من النار':'خذ من النار · يلزم تنزيل مجموعة'});return out;}if(s.phase==='meld'){if(s.pending.length){out.push({id:'cancel',label:'أعد المجموعات إلى يدك'});if((s.variant==='banakil'||s.pending.reduce((n,g)=>n+g.model.value,0)>=thresholdFor(s,p))&&(s.variant!=='concan'||s.pending.some(g=>g.model.type==='run'))&&(!declared||concanShape(s,s.pending.map(g=>g.cards)))&&(s.variant!=='concan'||!s.fireCardId||s.pending.some(g=>g.cards.some(c=>c.id===s.fireCardId))))out.push({id:'commit',label:'ثبّت التنزيل'});}else if(!s.opened[p]&&!declared&&opening(s,p))out.push({id:'auto-open',label:'نزّل افتتاحًا صالحًا تلقائيًا'});}return out;}
function act(s,p,id,rand){if(!choices(s,p).some(x=>x.id===id))throw Error('خيار غير متاح');if(id==='declare-concan'){s.concanDeclared??=[false,false,false,false];s.concanDeclared[p]=true;return s;}if(id.startsWith('draw:'))return draw(s,p,id.split(':')[1],rand);if(id==='commit')return commit(s,p);if(id==='cancel')return cancel(s,p);const openingGroups=opening(s,p);openingGroups.forEach(ids=>stage(s,p,ids));return commit(s,p);}
function bot(s,rand){const p=s.turn;if(s.phase==='draw'){const c=s.discard.at(-1),options=choices(s,p);const pickup=s.variant==='banakil'?!!c&&(groups(s,[...s.hands[p],c]).some(g=>g.ids.includes(c.id))||s.opened[p]&&s.melds.some(g=>g.owner%2===p%2&&analyze(s,[...g.cards,c]))):options.some(x=>x.id==='draw:discard');return act(s,p,pickup?'draw:discard':'draw:stock',rand);}if(s.phase==='discardFirst')return discard(s,p,s.hands[p].at(-1).id);if(s.phase==='meld'){
 if(!s.opened[p]){const declared=s.variant==='concan'&&s.concanDeclared?.[p];const packs=declared?committedConcanOpening(s,s.hands[p]):opening(s,p);if(packs){packs.forEach(ids=>stage(s,p,ids));commit(s,p);}}
 if(s.phase==='roundEnd'||s.phase==='over')return s;
 if(s.opened[p]){
  let group=groups(s,s.hands[p]).find(g=>s.variant==='banakil'?![2].includes(s.hands[p].length-g.ids.length):g.ids.length<s.hands[p].length);if(group){stage(s,p,group.ids);return s;}
  for(let i=0;i<s.melds.length;i++){const g=s.melds[i];if(s.variant==='banakil'&&g.owner%2!==p%2)continue;for(const c of s.hands[p])if((s.variant==='banakil'||s.hands[p].length>1)&&analyze(s,[...g.cards,c]))return extension(s,p,i,[c.id]);}
 }
 // Preserve cards near a useful group, discard isolated expensive cards.
 const keep=c=>s.hands[p].reduce((n,x)=>n+(x.id!==c.id&&(x.r===c.r||x.s===c.s&&Math.abs(x.r-c.r)<=2)?1:0),0)+(wild(s,c)?10:0);
 const card=[...s.hands[p]].sort((a,b)=>keep(a)-keep(b)||points(s,b)-points(s,a))[0];return discard(s,p,card.id);
 }return s;}
const api={create,analyze,concanShape,groups,opening,thresholdFor,choices,act,draw,stage,commit,cancel,extension,replace,discard,next,bot,points,finish,wild};root.Rummy=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/engines/concan.js */
(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards'):null),order=[14,2,3,4,5,6,7,11,12,13];
function valid(cards){if(cards.length<3)return false;if(cards.length<=4&&cards.every(c=>c.r===cards[0].r)&&new Set(cards.map(c=>c.s)).size===cards.length)return true;const a=[...cards].sort((a,b)=>order.indexOf(a.r)-order.indexOf(b.r));return a.every((c,i)=>c.s===a[0].s&&(!i||order.indexOf(c.r)===order.indexOf(a[i-1].r)+1));}
function create(o={}){const d=C.shuffle(C.deck().filter(c=>order.includes(c.r)),o.rand);const s={kind:'concan',phase:'offer',turn:0,hands:[d.splice(0,10),d.splice(0,10)],stock:d,offer:null,origin:'stock',melds:[[],[]],waste:[],scores:[0,0]};return reveal(s);}
function reveal(s){if(!s.stock.length){s.phase='over';s.draw=true;s.winners=[];return s;}s.offer=s.stock.pop();s.origin='stock';s.phase='offer';return s;}
function arrangements(s,p,includeOffer=true){const old=s.melds[p].flat(),pool=[...s.hands[p],...old,...(includeOffer&&s.offer?[s.offer]:[])],required=old.concat(includeOffer&&s.offer?[s.offer]:[]).map(c=>c.id),requiredMask=pool.reduce((m,c,i)=>m|(required.includes(c.id)?1<<i:0),0),groups=[];
 for(let m=1;m<1<<pool.length;m++){const cards=pool.filter((_,i)=>m&(1<<i));if(valid(cards))groups.push({m,cards});}
 const out=[];function visit(start,mask,list){if(list.length&&(mask&requiredMask)===requiredMask){const n=pool.filter((_,i)=>mask&(1<<i)).length;if(n>old.length)out.push({id:'reform:'+list.map(g=>g.cards.map(c=>c.id).join(',')).join('/'),label:list.map(g=>g.cards.map(c=>C.label(c)+C.symbol[c.s]).join(' ')).join(' | '),n});}
  for(let i=start;i<groups.length;i++)if(!(groups[i].m&mask))visit(i+1,mask|groups[i].m,[...list,groups[i]]);
 }visit(0,0,[]);return out.sort((a,b)=>b.n-a.n);
}
function reform(s,p,groups){if(s.turn!==p||s.phase!=='offer')throw Error('ليس دورك');const pool=[...s.hands[p],...s.melds[p].flat(),s.offer],ids=groups.flat();if(new Set(ids).size!==ids.length||ids.some(id=>!pool.some(c=>c.id===id))||!ids.includes(s.offer.id)||s.melds[p].flat().some(c=>!ids.includes(c.id)))throw Error('يجب استخدام الورقة المعروضة والحفاظ على كل الورق المنزّل');const cards=groups.map(g=>g.map(id=>pool.find(c=>c.id===id)));if(cards.some(g=>!valid(g)))throw Error('مجموعات غير صالحة');s.hands[p]=s.hands[p].filter(c=>!ids.includes(c.id));s.melds[p]=cards;s.offer=null;if(ids.length===11){s.phase='over';s.winners=[p];s.scores[p]=1;}else if(s.hands[p].length)s.phase='discard';else{s.turn=1-p;reveal(s);}return s;}
function choices(s,p=s.turn){if(s.turn!==p)return [];if(s.phase==='discard')return s.hands[p].map(c=>({id:'discard:'+c.id,label:'ارمِ '+C.label(c)+C.symbol[c.s]}));if(s.phase!=='offer')return [];const out=arrangements(s,p),forced=s.origin==='discard'&&s.melds[p].some(g=>valid([...g,s.offer]));if(!forced)out.push({id:'decline',label:s.origin==='discard'?'اترك المعروضة واسحب من الكومة':'مرّر الورقة إلى الخصم'});return out;}
function act(s,p,id){if(!choices(s,p).some(x=>x.id===id))throw Error('خيار غير متاح');if(id.startsWith('reform:'))return reform(s,p,id.slice(7).split('/').map(x=>x.split(',')));if(id.startsWith('discard:')){const k=s.hands[p].findIndex(c=>c.id===id.slice(8));s.offer=s.hands[p].splice(k,1)[0];s.origin='discard';s.phase='offer';s.turn=1-p;return s;}if(s.origin==='discard'){s.waste.push(s.offer);s.offer=null;return reveal(s);}s.turn=1-p;s.origin='discard';return s;}
function bot(s){const options=choices(s);if(!options.length)return s;return act(s,s.turn,options[0].id);}
const api={create,valid,arrangements,reform,choices,act,bot};root.Concan=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/engines/oono.js */
(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards'):null),colors=['red','yellow','green','blue'],names={red:'أحمر',yellow:'أصفر',green:'أخضر',blue:'أزرق'},labels={skip:'تخطي',reverse:'اعكس',draw2:'+2',wild:'اختار لونًا',draw4:'+4'};
function deck(){let n=0,d=[];for(const color of colors){d.push({id:'u'+n++,color,value:'0'});for(const value of [...Array.from({length:9},(_,i)=>String(i+1)),'skip','reverse','draw2'])for(let i=0;i<2;i++)d.push({id:'u'+n++,color,value});}for(const value of ['wild','draw4'])for(let i=0;i<4;i++)d.push({id:'u'+n++,color:'wild',value});return d;}
function create(o={}){const d=C.shuffle(deck(),o.rand),hands=Array.from({length:Math.max(2,Math.min(4,Number.isInteger(o.players)?o.players:4))},()=>d.splice(0,7));const top=d.splice(d.findIndex(c=>c.color!=='wild'),1)[0];const dealer=Math.floor((o.rand||Math.random)()*hands.length);return {kind:'oono',variant:o.variant||'oono',phase:'play',dealer,turn:(dealer+1)%hands.length,hands,stock:d,discard:[top],color:top.color,direction:1,debt:0,drawn:null,announced:false,vulnerable:null,moves:0,dry:0,scores:hands.map(()=>0)};}
function take(s,p,n){let drawn=[];while(n--){if(!s.stock.length&&s.discard.length>1){const top=s.discard.pop();s.stock=C.shuffle(s.discard);s.discard=[top];}if(!s.stock.length)break;drawn.push(s.stock.pop());}s.hands[p].push(...drawn);return drawn;}
function legal(s,p=s.turn){if(s.phase!=='play'||s.turn!==p)return [];const top=s.discard.at(-1);return s.hands[p].filter(c=>{
 if(s.debt)return s.variant==='oono-plus'&&((c.value==='draw2'&&top.value==='draw2')||(c.value==='draw4'&&['draw2','draw4'].includes(top.value)));
 if(c.value==='draw4'&&s.hands[p].some(x=>x.color===s.color))return false;
 if(s.drawn&&c.id!==s.drawn)return false;
 return c.color==='wild'||c.color===s.color||c.value===top.value;
 }).map(c=>c.id);}
function advance(s,skip=0){s.turn=(s.turn+s.direction*(skip+1)+s.hands.length*2)%s.hands.length;s.drawn=null;s.announced=false;s.moves++;return s;}
function finish(s,p){if(s.debt&&p!==null){take(s,(p+s.direction+s.hands.length)%s.hands.length,s.debt);s.debt=0;}s.scores=s.hands.map(h=>h.reduce((n,c)=>n+(/^\d$/.test(c.value)?+c.value:c.color==='wild'?50:20),0));s.phase='over';s.winners=p===null?[]:[p];s.draw=p===null;return s;}
function play(s,p,id,color){if(!legal(s,p).includes(id))throw Error('طابق اللون أو القيمة');const c=s.hands[p].find(c=>c.id===id);if(c.color==='wild'&&!color){s.phase='color';s.pending=id;return s;}if(c.color==='wild'&&!colors.includes(color))throw Error('اختار لونًا صحيحًا');s.vulnerable=null;const wasTwo=s.hands[p].length===2;const announced=s.announced;s.hands[p]=s.hands[p].filter(c=>c.id!==id);s.discard.push(c);s.color=c.color==='wild'?color:c.color;s.dry=0;let skip=0;
 if(c.value==='reverse'){s.direction*=-1;if(s.hands.length===2)skip=1;}if(c.value==='skip')skip=1;
 if(c.value==='draw2'||c.value==='draw4'){const twoSeatBonus=s.variant==='oono-plus'&&s.hands.length===2&&c.value==='draw4'&&s.debt===2&&s.discard.at(-2)?.value==='draw2'?2:0;s.debt+=(c.value==='draw2'?2:4)+twoSeatBonus;if(s.variant!=='oono-plus'){take(s,(p+s.direction+s.hands.length)%s.hands.length,s.debt);s.debt=0;skip=1;}}
 if(!s.hands[p].length)return finish(s,p);if(wasTwo&&!announced)s.vulnerable=p;return advance(s,skip);
}
function draw(s,p){if(s.phase!=='play'||s.turn!==p||s.drawn)throw Error('ليس وقت السحب');s.vulnerable=null;if(s.debt){take(s,p,s.debt);s.debt=0;return advance(s);}const drawn=take(s,p,1);if(!drawn.length){s.dry++;if(s.dry>=4)return finish(s,null);return advance(s);}s.drawn=drawn[0].id;if(!legal(s,p).length)return advance(s);return s;}
function choices(s,p=s.turn){if(p!==s.turn)return [];if(s.phase==='color')return colors.map(c=>({id:'color:'+c,label:names[c]}));if(s.phase!=='play')return [];const out=[];if(s.vulnerable!==null&&s.vulnerable!==p)out.push({id:'challenge',label:'تحدي أونو · الخصم لم يعلن'});if(s.hands[p].length===2&&!s.announced)out.push({id:'announce',label:'أونو!'});out.push(s.drawn?{id:'pass',label:'احتفظ بالمسحوبة ومرّر'}:{id:'draw',label:s.debt?'اسحب العقوبة · '+s.debt+' أوراق':'اسحب ورقة'});return out;}
function act(s,p,id){if(!choices(s,p).some(x=>x.id===id))throw Error('خيار غير متاح');if(id==='announce'){s.announced=true;return s;}if(id==='challenge'){take(s,s.vulnerable,2);s.vulnerable=null;return s;}if(id==='pass')return advance(s);if(id==='draw')return draw(s,p);const color=id.split(':')[1],pending=s.pending;delete s.pending;s.phase='play';return play(s,p,pending,color);}
function bot(s){const p=s.turn;if(s.phase==='color'){const color=[...colors].sort((a,b)=>s.hands[p].filter(c=>c.color===b).length-s.hands[p].filter(c=>c.color===a).length)[0];return act(s,p,'color:'+color);}if(s.vulnerable!==null&&s.vulnerable!==p)return act(s,p,'challenge');if(s.hands[p].length===2&&!s.announced)return act(s,p,'announce');const ids=legal(s,p);return ids.length?play(s,p,ids[0]):s.drawn?act(s,p,'pass'):draw(s,p);}
const api={create,deck,legal,play,draw,choices,act,bot,colors,names,labels};root.Oono=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/engines/tonj.js */
(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards'):null),rank=c=>c.r===14?1:c.r,red=c=>['H','D'].includes(c.s);
function create(o={}){const s={kind:'tonj',phase:'play',turn:0,reserves:[],stocks:[],wastes:[[],[]],houses:[],foundations:Array.from({length:8},()=>[]),exposed:[null,null],moves:0,seen:{},interruptLocked:false,lastInterrupt:null};for(let p=0;p<2;p++){const d=C.shuffle(C.deck().map(c=>({...c,id:p+'-'+c.id})),o.rand);s.reserves.push(d.splice(0,13));for(let i=0;i<4;i++)s.houses.push([d.shift()]);s.stocks.push(d);}s.turn=rank(s.reserves[0].at(-1))>=rank(s.reserves[1].at(-1))?0:1;return s;}
function sources(s,p){return [{type:'reserve',index:p,c:s.reserves[p].at(-1)},{type:'exposed',index:p,c:s.exposed[p]},...s.houses.map((a,i)=>({type:'house',index:i,c:a.at(-1)}))].filter(x=>x.c);}
function pileName(type,i){return type==='foundation'?'الأساس '+(i+1):type==='house'?'البيت '+(i+1):type==='reserve'?'احتياط الخصم':'نار الخصم';}
function raw(s,p){const moves=[];for(const src of sources(s,p)){
 for(let i=0;i<8;i++){const top=s.foundations[i].at(-1);if(!top?rank(src.c)===1:src.c.s===top.s&&rank(src.c)===rank(top)+1)moves.push({src,to:{type:'foundation',index:i}});}
 for(let i=0;i<8;i++){if(src.type==='house'&&src.index===i)continue;const top=s.houses[i].at(-1);if(!top||red(src.c)!==red(top)&&rank(src.c)===rank(top)-1)moves.push({src,to:{type:'house',index:i}});}
 for(const type of ['reserve','waste']){const pile=type==='reserve'?s.reserves[1-p]:s.wastes[1-p],top=pile.at(-1);if(top&&src.c.s===top.s&&Math.abs(rank(src.c)-rank(top))===1)moves.push({src,to:{type,index:1-p}});}
 }return moves;}
function choices(s,p=s.turn){if(s.phase!=='play'||p!==s.turn)return [];let all=raw(s,p);const reserve=all.filter(x=>x.src.type==='reserve'&&x.to.type==='foundation'),foundation=all.filter(x=>x.to.type==='foundation');if(reserve.length)all=reserve;else if(foundation.length)all=foundation;
 const out=all.map(x=>({id:`move:${x.src.type}:${x.src.index}:${x.to.type}:${x.to.index}`,label:C.label(x.src.c)+C.symbol[x.src.c.s]+' → '+pileName(x.to.type,x.to.index),...x}));if(!foundation.length){if(s.exposed[p])out.push({id:'end',label:'ارمِ المكشوفة وأنهِ الدور'});else if(s.reserves[p].length&&s.houses.some(a=>!a.length)){/* Empty houses must be filled from reserve before drawing. */}else out.push({id:'draw',label:'اكشف من كومتك'});}return out;}
function check(s){for(let p=0;p<2;p++)if(!s.reserves[p].length&&!s.stocks[p].length&&!s.wastes[p].length&&!s.exposed[p]){s.phase='over';s.winners=[p];}return s;}
function endTurn(s){s.turn=1-s.turn;s.interruptLocked=false;const key=JSON.stringify([s.turn,...[s.reserves,s.stocks,s.wastes,s.houses,s.foundations].map(a=>a.map(p=>p.map(c=>c.id)))]);s.seen[key]=(s.seen[key]||0)+1;if(s.seen[key]>=3){s.phase='over';s.draw=true;s.winners=[];}return check(s);}
function interrupt(s,p){if(s.phase!=='play'||p===s.turn||![0,1].includes(p)||s.interruptLocked)throw Error('طنج غير متاحة الآن');const opponent=s.turn;s.turn=p;s.interruptLocked=true;s.lastInterrupt={by:p,from:opponent,atMove:s.moves};return s;}
function act(s,p,id,rand){const option=choices(s,p).find(x=>x.id===id);if(!option)throw Error('تونج: أكمل النقل الإلزامي واتبع ترتيب الأوراق');if(id==='draw'){
 if(!s.stocks[p].length){s.stocks[p]=C.shuffle([...s.wastes[p]].reverse(),rand);s.wastes[p]=[];}if(!s.stocks[p].length)return endTurn(s);s.exposed[p]=s.stocks[p].pop();s.moves++;return check(s);
 }if(id==='end'){s.wastes[p].push(s.exposed[p]);s.exposed[p]=null;return endTurn(s);}
 const {src,to}=option;let c;if(src.type==='exposed'){c=s.exposed[p];s.exposed[p]=null;}else c=(src.type==='reserve'?s.reserves[src.index]:s.houses[src.index]).pop();const dest=to.type==='foundation'?s.foundations[to.index]:to.type==='house'?s.houses[to.index]:to.type==='reserve'?s.reserves[to.index]:s.wastes[to.index];dest.push(c);s.moves++;return check(s);
}
function bot(s,rand){const p=s.turn,all=choices(s,p);if(!all.length)return endTurn(s);
 // After extended play, occasionally uncover a buried house card instead of
 // endlessly recycling an exposed card. Never override compulsory A..K builds.
 const pick=rand||Math.random;
 // A late-game bot must sometimes uncover a buried card by pushing
 // a house card to a legal opponent reserve; otherwise the same stock
 // and exposed card can cycle indefinitely with no foundation progress.
 const diversion=all.filter(x=>x.src?.type==='house'&&x.to?.type==='reserve'&&s.houses[x.src.index].length>1);
 if(s.moves>250&&diversion.length&&pick()<0.10)
   return act(s,p,diversion[Math.floor(pick()*diversion.length)].id,rand);
 // Small legal exploration keeps the agent from deterministically repeating
 // the same non-progressing choices. Compulsory foundation moves remain
 // compulsory because choices() filters them before this stage.
 if(s.moves>500&&pick()<0.05)
   return act(s,p,all[Math.floor(pick()*all.length)].id,rand);
 const discover=all.filter(x=>x.src?.type==='house'&&x.to?.type==='house'&&s.houses[x.src.index].length>1);
 if(s.moves>250&&discover.length&&pick()<0.3)
   return act(s,p,discover[Math.floor(pick()*discover.length)].id,rand);
 const options=all.filter(x=>{if(!x.src)return true;if(x.src.type==='house'&&x.to.type==='house'&&s.houses[x.src.index].length===1&&!s.houses[x.to.index].length)return false;return true;});let choice=options.find(x=>x.to?.type==='foundation')||options.find(x=>x.src?.type==='reserve')||options.find(x=>x.src?.type==='exposed')||options.find(x=>x.id==='draw');if(!choice){const candidate=options.find(x=>x.src?.type==='house'&&x.to.type!=='house'&&x.to.type!=='reserve');choice=candidate||options.find(x=>x.id==='end')||options[0]||all[0];}return act(s,p,choice.id,rand);}
const api={create,choices,act,bot,raw,interrupt};root.Tonj=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/engines/deal.js */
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
function check(s){s.scores=[0,1,2,3].map(p=>complete(s,p));if(s.scores[s.actor]>=3){s.phase='over';s.turn=s.actor;s.winners=[s.actor];}return s;}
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

;
/* SOURCE src/engines/dama.js */
(function(root){'use strict';
const dirs=[[0,1],[0,-1],[1,0],[-1,0]],at=(x,y)=>y*8+x,inside=(x,y)=>x>=0&&x<8&&y>=0&&y<8;
function create(){const board=Array(64).fill(null);for(let x=0;x<8;x++){for(const y of [1,2])board[at(x,y)]={p:1,king:false};for(const y of [5,6])board[at(x,y)]={p:0,king:false};}return {kind:'dama',phase:'play',turn:0,board,moves:0,quiet:0,seen:{},last:null};}
function paths(board,from,piece,path=[],taken=[],previous=null){let out=[];const x=from%8,y=Math.floor(from/8);for(const [dx,dy] of dirs){if(!piece.king&&dy===(piece.p===0?1:-1))continue;if(previous&&dx===-previous[0]&&dy===-previous[1])continue;let nx=x+dx,ny=y+dy,enemy=null;while(inside(nx,ny)){const i=at(nx,ny),c=board[i];if(c){if(c.p===piece.p||enemy!==null)break;enemy=i;}else if(enemy!==null){const b=board.slice();b[from]=null;b[enemy]=null;b[i]=piece;const more=paths(b,i,piece,[...path,i],[...taken,enemy],[dx,dy]);out.push(...(more.length?more:[{path:[...path,i],taken:[...taken,enemy]}]));if(!piece.king)break;}else if(!piece.king)break;nx+=dx;ny+=dy;}}return out;}
function legal(s,p=s.turn){if(s.phase!=='play'||p!==s.turn)return [];let captures=[],moves=[];s.board.forEach((piece,from)=>{if(piece?.p!==p)return;captures.push(...paths(s.board,from,piece).map(x=>({from,...x})));const x=from%8,y=Math.floor(from/8);for(const [dx,dy] of dirs){if(!piece.king&&(dy===0||dy===(p===0?1:-1)))continue;let nx=x+dx,ny=y+dy;while(inside(nx,ny)&&!s.board[at(nx,ny)]){moves.push({from,path:[at(nx,ny)],taken:[]});if(!piece.king)break;nx+=dx;ny+=dy;}}});if(captures.length){const n=Math.max(...captures.map(x=>x.taken.length));return captures.filter(x=>x.taken.length===n);}return moves;}
function choices(s,p=s.turn){return legal(s,p).map(m=>({...m,id:m.from+':'+m.path.join(','),label:'من '+(m.from+1)+' إلى '+m.path.map(x=>x+1).join(' ← ')+(m.taken.length?' · خذ '+m.taken.length:'')}));}
function kingMajorityWinner(board){const alive=[[],[]];for(const c of board)if(c)alive[c.p].push(c);for(let p=0;p<2;p++)if(alive[p].length===2&&alive[p].every(c=>c.king)&&alive[1-p].length===1&&alive[1-p][0].king)return p;return null;}
function act(s,p,id){const m=choices(s,p).find(x=>x.id===id);if(!m)throw Error('اختار حركة قانونية؛ الأخذ الأكبر إلزامي');const c=s.board[m.from],wasKing=c.king;s.board[m.from]=null;m.taken.forEach(i=>s.board[i]=null);const to=m.path.at(-1);if(Math.floor(to/8)===(p===0?0:7))c.king=true;s.board[to]=c;s.last=m;s.moves++;s.quiet=m.taken.length||!wasKing?0:s.quiet+1;s.turn=1-p;const key=s.turn+':'+s.board.map(c=>c?''+c.p+Number(c.king):'_').join('');s.seen[key]=(s.seen[key]||0)+1;const kingWinner=kingMajorityWinner(s.board);if(!legal(s).length){s.phase='over';s.winners=[p];}else if(kingWinner!==null){s.phase='over';s.winners=[kingWinner];}else if(s.quiet>=80||s.seen[key]>=3||[0,1].every(p=>s.board.filter(c=>c?.p===p).length===1)&&s.board.filter(Boolean).every(c=>c.king)){s.phase='over';s.draw=true;s.winners=[];}return s;}
function bot(s,rand){if(s.phase==='over')return s;const options=choices(s);if(!options.length){s.phase='over';s.winners=[1-s.turn];return s;}const p=s.turn,score=m=>{const b=s.board.slice(),piece=b[m.from];b[m.from]=null;m.taken.forEach(i=>b[i]=null);const to=m.path.at(-1);b[to]={...piece,king:piece.king||Math.floor(to/8)===(p===0?0:7)};const replies=legal({...s,board:b,turn:1-p},1-p);return m.taken.length*100+(b[to].king&&!piece.king?40:0)-(replies.some(x=>x.taken.includes(to))?55:0)+(piece.king?0:p===0?7-Math.floor(to/8):Math.floor(to/8))+(rand?rand():Math.random())*4;};return act(s,p,options.map(m=>({m,v:score(m)})).sort((a,b)=>b.v-a.v)[0].m.id);}
const api={create,legal,choices,act,bot,paths};root.Dama=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/engines/backgammon.js */
(function(root){'use strict';
// Each point is a bottom-to-top stack. Mixed stacks preserve pinned men.
const clone=s=>({...s,points:s.points.map(a=>a.slice()),bar:[...s.bar],off:[...s.off],released:[...s.released]});
// Every roll must be an integer 1..6. Validate all injected/random values
// before changing match state, including the initial starter draw.
function die(rand){if(typeof rand!=='function')throw Error('مولد النرد غير صالح');const value=rand();if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>=1)throw Error('نتيجة النرد العشوائية غير صالحة');return 1+Math.floor(value*6);}
function index(s,p,progress){return s.variant==='tawla31'?(progress+p*12)%24:p===0?progress:23-progress;}
function progress(s,p,i){return s.variant==='tawla31'?(i-p*12+24)%24:p===0?i:23-i;}
function create(o={}){const s={kind:'backgammon',variant:o.variant||'shesh',phase:'roll',turn:0,points:Array.from({length:24},()=>[]),bar:[0,0],off:[0,0],released:[false,false],dice:[],remaining:[],moves:0,last:null,stalled:0};for(let p=0;p<2;p++)for(const [r,n] of s.variant==='shesh'?[[0,2],[11,5],[16,3],[18,5]]:[[0,15]])s.points[index(s,p,r)].push(...Array(n).fill(p));if(['shesh','mahbooseh','tawla31'].includes(s.variant)){
 const rng=o.rand||Math.random;
 s.openingRolls=[];
 let chosen=false;
 for(let attempt=0;attempt<128;attempt++){
  const pair=[die(rng),die(rng)];
  s.openingRolls.push(pair);
  if(pair[0]!==pair[1]){s.turn=pair[0]>pair[1]?0:1;chosen=true;break;}
 }
 if(!chosen)throw Error('تعذر تحديد البادئ: النرد متعادل باستمرار');
 s.startTurn=s.turn;
}return s;}
function pinnedHome(s,p){
 return s.variant==='mahbooseh'&&s.points.some((a,i)=>progress(s,p,i)>=18&&a.includes(p)&&a.at(-1)!==p);
}
function allHome(s,p){return !s.bar[p]&&s.points.every((a,i)=>!a.includes(p)||progress(s,p,i)>=18);}
function raw(s,p,d){let out=[];const sources=s.bar[p]?[-1]:s.points.flatMap((a,i)=>a.at(-1)===p?[i]:[]);for(const from of sources){const r=from===-1?-1:progress(s,p,from);if(s.variant==='tawla31'&&!s.released[p]&&r===0&&s.points.some((a,i)=>a.includes(p)&&progress(s,p,i)>0))continue;const nr=r+d;if(nr>=24){if(allHome(s,p)&&!pinnedHome(s,p)&&(nr===24||!s.points.some((a,i)=>a.includes(p)&&progress(s,p,i)<r)))out.push({from,to:24,die:d});continue;}const to=index(s,p,nr),a=s.points[to],other=a.filter(x=>x!==p).length;if(s.variant==='tawla31'?other>0:other>=2||a.length>1&&a.at(-1)!==p)continue;out.push({from,to,die:d});}return out;}
function apply(s,p,m){if(m.from===-1)s.bar[p]--;else s.points[m.from].pop();if(m.to===24)s.off[p]++;else{const a=s.points[m.to];if(s.variant==='shesh'&&a.length===1&&a[0]!==p){s.bar[1-p]++;a.pop();}a.push(p);if(s.variant==='tawla31'&&progress(s,p,m.to)>=12)s.released[p]=true;}return s;}
function sequences(s,p,dice){if(!dice.length)return [[]];let out=[];for(const d of new Set(dice)){const rest=[...dice];rest.splice(rest.indexOf(d),1);for(const m of raw(s,p,d)){const next=apply(clone(s),p,m);out.push(...sequences(next,p,rest).map(t=>[m,...t]));}}return out.length?out:[[]];}
function legal(s,p=s.turn){if(p!==s.turn||s.phase!=='move')return [];let seq=sequences(s,p,s.remaining),n=Math.max(...seq.map(a=>a.length));seq=seq.filter(a=>a.length===n);if(n===1&&new Set(s.remaining).size>1){const high=Math.max(...seq.map(a=>a[0].die));seq=seq.filter(a=>a[0].die===high);}const seen=new Set();return seq.filter(a=>a.length).map(a=>a[0]).filter(m=>{const k=JSON.stringify(m);if(seen.has(k))return false;seen.add(k);return true;});}
function finishTurn(s){s.turn=1-s.turn;s.phase='roll';s.remaining=[];return s;}
function check(s,p){if(s.off[p]===15){s.phase='over';s.winners=[p];s.pointsWon=s.off[1-p]?1:2;return true;}if(s.variant==='mahbooseh'){const q=1-p,a=s.points[index(s,q,0)];if(a.length>=2&&a[0]===q&&a.filter(x=>x===q).length===1&&a.at(-1)===p){s.phase='over';s.winners=[p];s.pointsWon=2;s.heldStart=q;return true;}}return false;}
function roll(s,p,rand=Math.random){if(s.turn!==p||s.phase!=='roll')throw Error('ليس وقت رمي النرد');const pair=[die(rand),die(rand)];s.dice=pair;s.remaining=s.dice[0]===s.dice[1]?Array(4).fill(s.dice[0]):s.dice.slice();s.phase='move';s.last=null;if(!legal(s).length){s.stalled++;finishTurn(s);if(s.stalled>=200){s.phase='over';s.draw=true;s.winners=[];}}else s.stalled=0;return s;}
function choices(s,p=s.turn){if(p!==s.turn)return [];if(s.phase==='roll')return [{id:'roll',label:'ارمِ النرد'}];return legal(s,p).map(m=>({...m,id:[m.from,m.to,m.die].join(':'),label:(m.from===-1?'أدخل من البار':'نقطة '+(m.from+1))+' ← '+(m.to===24?'إخراج':'نقطة '+(m.to+1))+' · نرد '+m.die}));}
function act(s,p,id){if(id==='roll')return roll(s,p);const m=choices(s,p).find(x=>x.id===id);if(!m)throw Error('استخدم أكبر عدد ممكن من النرد');apply(s,p,m);s.remaining.splice(s.remaining.indexOf(m.die),1);s.moves++;s.last=m;if(!check(s,p)&&(!s.remaining.length||!legal(s).length))finishTurn(s);return s;}
function bot(s){if(s.phase==='roll')return roll(s,s.turn);const p=s.turn,opts=choices(s),score=m=>{const a=m.to===24?[]:s.points[m.to];return (m.to===24?35:0)+(a.length===1&&a[0]!==p?25:0)+(a.at(-1)===p?4:0)+(m.from===-1?40:0)+(m.from>=0&&s.points[m.from].length===2?-3:0)+Math.random()*3;};return act(s,p,opts.sort((a,b)=>score(b)-score(a))[0].id);}
// Save/resume safety for the 31-point variant only. This checks observable
// physical/game invariants; it does NOT adjudicate the unpublished six-point
// home-closure win. Other backgammon variants retain their previous policy.
function validSaved(s){
 try{
  const integer=n=>Number.isSafeInteger(n),seat=n=>n===0||n===1;
  const dieOK=n=>integer(n)&&n>=1&&n<=6;
  if(!s||s.kind!=='backgammon'||s.variant!=='tawla31'||
    !['roll','move','over'].includes(s.phase)||!seat(s.turn)||
    !integer(s.moves)||s.moves<0||!integer(s.stalled)||s.stalled<0||s.stalled>200)return false;
  if(!Array.isArray(s.points)||s.points.length!==24||
    !Array.isArray(s.bar)||s.bar.length!==2||s.bar[0]!==0||s.bar[1]!==0||
    !Array.isArray(s.off)||s.off.length!==2||s.off.some(n=>!integer(n)||n<0||n>15)||
    !Array.isArray(s.released)||s.released.length!==2||s.released.some(v=>typeof v!=='boolean'))return false;
  const counts=[...s.off];
  for(const pile of s.points){
   if(!Array.isArray(pile)||pile.length>15||
     pile.some(x=>!seat(x))||(pile.includes(0)&&pile.includes(1)))return false;
   for(const p of pile)counts[p]++;
  }
  if(counts[0]!==15||counts[1]!==15)return false;
  for(const p of [0,1])if(!s.released[p]&&
   (s.off[p]>0||s.points.some((pile,i)=>pile.includes(p)&&progress(s,p,i)>=12)))return false;
  if(!Array.isArray(s.openingRolls)||s.openingRolls.length<1||s.openingRolls.length>128||
    !s.openingRolls.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(dieOK))||
    !s.openingRolls.slice(0,-1).every(pair=>pair[0]===pair[1]))return false;
  const opening=s.openingRolls.at(-1);
  if(opening[0]===opening[1]||!seat(s.startTurn)||
    s.startTurn!==(opening[0]>opening[1]?0:1))return false;
  if(!Array.isArray(s.dice)||![0,2].includes(s.dice.length)||!s.dice.every(dieOK)||
    !Array.isArray(s.remaining)||s.remaining.length>4||
    !s.remaining.every(dieOK))return false;
  if(s.phase==='move'&&(!s.remaining.length||s.dice.length!==2))return false;
  // A real turn with zero playable moves immediately advances to 'roll' in
  // roll()/act(). Reject corrupt saved 'move' states that strand the bot/UI.
  if(s.phase==='move'&&!s.remaining.some(d=>raw(s,s.turn,d).length>0))return false;
  if(s.phase==='roll'&&s.remaining.length!==0)return false;
  const [a,b]=s.dice;
  if(s.dice.length===0&&s.remaining.length>0)return false;
  if(s.dice.length===2&&
   (a===b?s.remaining.some(d=>d!==a):
    s.remaining.some(d=>d!==a&&d!==b)||
    s.remaining.filter(d=>d===a).length>1||
    s.remaining.filter(d=>d===b).length>1))return false;
  if(s.last!==null){
   if(!s.last||typeof s.last!=='object'||!integer(s.last.from)||s.last.from<0||s.last.from>=24||
     !integer(s.last.to)||s.last.to<0||s.last.to>24||
     !dieOK(s.last.die)||!s.dice.includes(s.last.die)||s.moves<1)return false;
  }
  if(s.phase==='over'){
   if(!Array.isArray(s.winners))return false;
   if(s.draw===true){
    if(s.winners.length!==0||s.stalled!==200||s.pointsWon!==undefined)return false;
   }else{
    if(s.draw!==undefined||s.winners.length!==1||!seat(s.winners[0])||
      s.off[s.winners[0]]!==15||
      s.pointsWon!==(s.off[1-s.winners[0]]>0?1:2))return false;
   }
  }else{
   if(s.winners!==undefined||s.draw!==undefined||s.pointsWon!==undefined||
     s.stalled>=200)return false;
  }
  return true;
 }catch{return false;}
}
const api={create,index,progress,raw,legal,choices,act,bot,roll,allHome,sequences,apply,pinnedHome,validSaved};root.Backgammon=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/engines/race.js */
(function(root){'use strict';const C=root.Cards||(typeof require==='function'?require('./cards'):null);
// A malformed injected RNG must not produce a 7/NaN die or mutate the match.
function rollDie(rand){const source=rand===undefined?Math.random:rand;if(typeof source!=='function')throw Error('مولد النرد غير صالح');const value=source();if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>=1)throw Error('نتيجة النرد العشوائية غير صالحة');return 1+Math.floor(value*6);}
function create(o={}){const jack=!!o.variant&&o.variant!=='ludo',s={kind:'race',variant:o.variant||'ludo',jack,partner:jack,phase:jack?'play':'roll',turn:0,positions:Array.from({length:4},()=>[-1,-1,-1,-1]),moves:0,dice:null,sixes:0,last:null};if(!jack){s.players=[2,3,4].includes(o.players)?o.players:4;if(o.quick===true){s.quick=true;seats(s).forEach(p=>{s.positions[p][0]=0;});}}if(jack){s.stock=C.shuffle(C.deck(),o.rand);s.discard=[];s.hands=[[],[],[],[]];deal(s,o.rand);}return s;}
function seats(s){return !s.jack&&s.players===2?[0,2]:!s.jack&&s.players===3?[0,1,2]:[0,1,2,3];}
function nextSeat(s,p){const list=seats(s);return list[(list.indexOf(p)+1)%list.length];}
function deal(s,rand){for(let i=0;i<4;i++)for(let p=0;p<4;p++){if(!s.stock.length){s.stock=C.shuffle(s.discard,rand);s.discard=[];}s.hands[p].push(s.stock.pop());}return s;}
const size=s=>s.jack?64:52,finish=s=>s.jack?67:56,home=s=>s.jack?64:51;
function absolute(s,p,pos){return (pos+p*(size(s)/4))%size(s);}
function occupants(s,abs){let out=[];s.positions.forEach((a,p)=>a.forEach((r,i)=>{if(r>=0&&r<home(s)&&absolute(s,p,r)===abs)out.push({p,i,r});}));return out;}
function protectedPawn(s,p,i){const r=s.positions[p][i];if(!s.jack)return false;if(r===0||r>=64)return true;if(r<0)return false;return occupants(s,(absolute(s,p,r)+63)%64).some(x=>x.p===p);}
function linkedBasePawn(s,p,i){return s.positions[p][i]===0&&occupants(s,(absolute(s,p,0)+63)%64).some(x=>x.p===p&&x.i!==i);}
function controlled(s,p){return s.jack&&s.positions[p].every(r=>r>=64)?(p+2)%4:p;}
function step(s,actor,p,i,n,king=false){const r=s.positions[p][i],L=size(s),F=finish(s);if(r<0||r===F&&!s.jack)return null;let to=r+n;if(n<0){if(r>=home(s))return null;to=(to+L)%L;}if(to>F||to<0)return null;if(s.jack&&r>=L&&n<0)return null;const t={...s,positions:s.positions.map(a=>a.slice())};for(let k=1;k<=Math.abs(n);k++){let nr=n>0?r+k:(r-k+L)%L;if(nr>=home(s)){if(s.jack&&t.positions[p].some((v,j)=>j!==i&&v===nr))return null;continue;}const occ=occupants(t,absolute(s,p,nr));for(const x of occ){if(x.p===p&&x.i===i)continue;const end=k===Math.abs(n);if(s.jack){if(x.p===p||protectedPawn(t,x.p,x.i)&&(!king||x.r===0&&!(s.variant==='jackaroo-complex'&&linkedBasePawn(s,x.p,x.i))))return null;if(king||end)t.positions[x.p][x.i]=-1;}else{const safe=absolute(t,p,nr)%13===0||absolute(t,p,nr)%13===8;if(occ.filter(z=>z.p===x.p).length>=2&&x.p!==p)return null;if(end&&x.p!==p&&!safe)t.positions[x.p][x.i]=-1;}}}t.positions[p][i]=to;return t.positions;}
function enter(s,p,i){if(s.positions[p][i]!==-1)return null;const occ=occupants(s,absolute(s,p,0));if(s.jack&&occ.some(x=>{const replaceOwn=s.variant==='jackaroo-complex'&&x.p===p&&linkedBasePawn(s,p,x.i);return !replaceOwn&&(x.p===p||protectedPawn(s,x.p,x.i));}))return null;if(!s.jack&&occ.some(x=>x.p!==p&&occ.filter(y=>y.p===x.p).length>=2))return null;const a=s.positions.map(a=>a.slice());if(s.jack)occ.forEach(x=>a[x.p][x.i]=-1);a[p][i]=0;return a;}
function moveOptions(s,p){const out=[],owner=controlled(s,p),add=(id,label,positions,card)=>{if(positions)out.push({id,label,positions,card});};if(!s.jack){for(let i=0;i<4;i++)add('move:'+i,'حرّك القطعة '+(i+1),s.positions[p][i]===-1?s.dice===6?enter(s,p,i):null:step(s,p,p,i,s.dice),null);return out;}
 const complex=s.variant==='jackaroo-complex';for(const c of s.hands[p]){const prefix=c.id+':',label=C.label(c)+' '+C.symbol[c.s]+' · ';if([14,13].includes(c.r))for(let i=0;i<4;i++)add(prefix+'out:'+i,label+'أخرج القطعة '+(i+1),enter(s,owner,i),c.id);
 const numbers=c.r===14?[1,11]:c.r===4?[-4]:c.r===13?(complex?[13]:[]):c.r===11?[]:[c.r];
 for(const n of numbers)for(let q=0;q<4;q++){if(q!==owner&&!(complex&&c.r===5))continue;for(let i=0;i<4;i++){if(q!==owner&&protectedPawn(s,q,i))continue;add(prefix+q+':'+i+':'+n,label+'قطعة '+(i+1)+(q!==owner?' للاعب '+(q+1):'')+' '+(n<0?'ارجع 4':'تقدّم '+n),step(s,p,q,i,n,complex&&c.r===13),c.id);}}
 if(c.r===11)for(let i=0;i<4;i++)if(s.positions[owner][i]>=0&&!protectedPawn(s,owner,i))for(let q=0;q<4;q++)if(q%2!==p%2)for(let j=0;j<4;j++)if(s.positions[q][j]>=0&&!protectedPawn(s,q,j)){const a=s.positions.map(a=>a.slice()),absA=absolute(s,owner,a[owner][i]),absB=absolute(s,q,a[q][j]);a[owner][i]=(absB-owner*16+64)%64;a[q][j]=(absA-q*16+64)%64;add(prefix+'swap:'+i+':'+q+':'+j,label+'بدّل قطعتك '+(i+1)+' بقطعة '+(j+1)+' للاعب '+(q+1),a,c.id);}
 if(c.r===7)for(let i=0;i<4;i++)for(let j=0;j<4;j++)if(i!==j)for(let n=1;n<7;n++){const a=step(s,p,owner,i,n);if(a)add(prefix+'split:'+i+':'+j+':'+n,label+'قسّم 7: القطعة '+(i+1)+' ← '+n+'، القطعة '+(j+1)+' ← '+(7-n),step({...s,positions:a},p,owner,j,7-n),c.id);}
 }return out;}
function choices(s,p=s.turn){if(p!==s.turn||s.phase==='over')return [];if(s.phase==='roll')return [{id:'roll',label:'ارمِ النرد'}];const out=moveOptions(s,p);if(out.length)return out;if(s.jack)return s.hands[p].map(c=>({id:'discard:'+c.id,label:'لا حركة ممكنة · ارمِ '+C.label(c)+' '+C.symbol[c.s],card:c.id}));return [{id:'pass',label:'لا حركة متاحة · مرّر'}];}
function act(s,p,id,rand){const choice=choices(s,p).find(x=>x.id===id);if(!choice)throw Error('هذه الحركة غير متاحة');if(id==='roll'){const die=rollDie(rand);s.dice=die;s.sixes=s.dice===6?s.sixes+1:0;if(s.sixes===3){s.last={p,label:'ثالث ستة متتالية · انتهى الدور'};s.turn=nextSeat(s,p);s.sixes=0;return s;}s.phase='move';return s;}if(choice.positions)s.positions=choice.positions;s.last={p,label:choice.label};s.moves++;
 if(s.jack){const i=s.hands[p].findIndex(c=>c.id===choice.card);s.discard.push(s.hands[p].splice(i,1)[0]);const team=[p,(p+2)%4];if(team.every(q=>s.positions[q].every(r=>r>=64))){s.phase='over';s.winners=team;return s;}if(s.hands.every(h=>!h.length))deal(s,rand);s.turn=(p+1)%4;while(!s.hands[s.turn].length)s.turn=(s.turn+1)%4;}
 else{if(s.quick?s.positions[p].some(r=>r===56):s.positions[p].every(r=>r===56)){s.phase='over';s.winners=[p];return s;}if(s.dice!==6){s.turn=nextSeat(s,p);s.sixes=0;}s.phase='roll';}return s;}
function bot(s,rand=Math.random){const opts=choices(s),p=s.turn;if(s.phase==='roll'||!opts[0]?.positions)return act(s,p,opts[0].id,rand);const score=o=>{let n=0;o.positions.forEach((a,q)=>a.forEach((r,i)=>{const old=s.positions[q][i],own=s.jack?q%2===p%2:q===p;n+=(own?1:-1)*((r<0?0:r+10)-(old<0?0:old+10));if(own&&r>=size(s)&&old<size(s))n+=100;}));return n+rand()*5;};return act(s,p,opts.map(o=>({o,n:score(o)})).sort((a,b)=>b.n-a.n)[0].o.id,rand);}
const api={create,choices,act,bot,moveOptions,step,enter,protectedPawn,controlled,absolute,occupants,size,finish,home,seats};root.Race=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/engines/ronda.js */
(function(root){'use strict';const C=root.Cards||(typeof require==='function'?require('./cards'):null),ranks=[1,2,3,4,5,6,7,10,11,12];
function deck(){return C.suits.flatMap(s=>ranks.map(r=>({id:s+r,s,r,ronda:true})));}
function create(o={}){const stock=C.shuffle(deck(),o.rand),table=[];for(let i=stock.length-1;i>=0&&table.length<4;i--)if(!table.some(c=>c.r===stock[i].r))table.push(stock.splice(i,1)[0]);const s={kind:'ronda',phase:'play',turn:0,dealer:1,stock,table,hands:[[],[]],captured:[[],[]],scores:[0,0],bonus:[0,0],last:null,lastCapture:null,chain:null,moves:0};return deal(s);}
function deal(s){for(let p=0;p<2;p++)s.hands[p]=s.stock.splice(0,3);return s;}
function capture(s,c){const out=[];let r=ranks.indexOf(c.r);if(!s.table.some(x=>x.r===c.r))return [];while(r<ranks.length){const found=s.table.filter(x=>x.r===ranks[r]);if(!found.length)break;out.push(...found.map(x=>x.id));r++;}return out;}
function legal(s,p=s.turn){return p===s.turn&&s.phase==='play'?s.hands[p].map(c=>c.id):[];}
function play(s,p,id){if(!legal(s,p).includes(id))throw Error('ليست ورقتك');const c=s.hands[p].splice(s.hands[p].findIndex(c=>c.id===id),1)[0],chain=s.chain;let picked=[],bonus=0,n=0;
 if(chain&&chain.rank===c.r&&chain.p!==p&&chain.count<4){n=chain.count+1;const prior=chain.ids.map(id=>s.captured[chain.p].find(x=>x.id===id)).filter(Boolean);s.captured[chain.p]=s.captured[chain.p].filter(x=>!chain.ids.includes(x.id));s.bonus[chain.p]-=chain.bonus;picked=[...prior,c];bonus=n===3?5:10;}
 else{const ids=capture(s,c);if(ids.length){picked=[c,...s.table.filter(x=>ids.includes(x.id))];s.table=s.table.filter(x=>!ids.includes(x.id));if(s.last?.p!==p&&s.last?.card.r===c.r&&ids.includes(s.last.card.id)){n=2;bonus=1;}if(!s.table.length)bonus++;}else s.table.push(c);}
 if(picked.length){s.captured[p].push(...picked);s.bonus[p]+=bonus;s.lastCapture={p,card:c};s.chain=n?{p,rank:c.r,count:n,ids:picked.map(x=>x.id),bonus}:null;}else s.chain=null;
 s.last={p,card:c,picked:picked.map(x=>x.id),bonus};s.moves++;s.turn=1-p;if(s.hands.every(h=>!h.length)){if(s.stock.length)deal(s);else{const taker=s.lastCapture?.p??s.dealer;s.captured[taker].push(...s.table);s.table=[];if(s.last?.p===s.dealer){const didCapture=Boolean(s.last.picked?.length);if(didCapture&&s.last.card.r===12)s.bonus[s.dealer]+=5;else if(!didCapture||s.last.card.r===1)s.bonus[1-s.dealer]+=5;}s.scores=s.captured.map((a,p)=>a.length+s.bonus[p]);s.phase='over';s.winners=s.scores[0]===s.scores[1]?[0,1]:[s.scores[0]>s.scores[1]?0:1];s.draw=s.winners.length===2;}}return s;}
function choices(s,p=s.turn){return legal(s,p).map(id=>{const c=s.hands[p].find(x=>x.id===id);return {id,label:c.r+' '+C.symbol[c.s]+' · '+(capture(s,c).length?'خذ '+capture(s,c).length+' أوراق':'ضع على الطاولة')};});}
function act(s,p,id){return play(s,p,id);}
function bot(s,rand){const h=s.hands[s.turn],score=c=>capture(s,c).length+(s.chain?.rank===c.r?10:0)+(rand?rand():Math.random())*.1;return play(s,s.turn,[...h].sort((a,b)=>score(b)-score(a))[0].id);}
const api={create,deck,capture,legal,play,choices,act,bot};root.Ronda=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/views/tarneeb-hud.js */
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

;
/* SOURCE src/views/syrian41-hud.js */
(function(root){
'use strict';
/* Game02 visual aid only: rules remain in src/engines/individual.js. */
function render(s,C,esc){
 if(!s||s.kind!=='individual'||s.variant!=='syrian')return '';
 const bids=Array.isArray(s.bids)?s.bids:[null,null,null,null];
 const tricks=Array.isArray(s.tricks)?s.tricks:[0,0,0,0];
 const sum=bids.reduce((n,b)=>n+(Number.isInteger(b)?b:0),0);
 const chosen=bids.filter(b=>b!==null).length;
 const tricksDone=tricks.reduce((n,b)=>n+b,0);
 const totalTricks=Math.min(13,tricksDone);
 const round=esc(s.round);
 const dealer=Number.isInteger(s.dealer)?s.dealer:0;
 const trump=C.symbol[s.trump]||'—';
 const revealed=s.revealed?C.label(s.revealed)+' '+(C.symbol[s.revealed.s]||''):'—';
 const ownBid=bids[0]===null?'—':esc(bids[0]);
 const ownTricks=esc(tricks[0]);
 const phase=s.phase==='bid'?'الطلبات':s.phase==='play'?'اللعب':s.phase==='collect'?'حسم اللمة':s.phase==='roundEnd'?'الجولة انتهت':'المباراة انتهت';
 const bidProgress=s.phase==='bid'?chosen+' من ٤ لاعبين':'٤ من ٤ لاعبين';
 const gap=Math.max(0,11-sum);
 const tiles=[
  ['round','الجولة والموزّع',round+' · المقعد '+esc(dealer+1)],
  ['trump','الطرنيب · الورقة المكشوفة',trump+' · '+esc(revealed)],
  ['bids','مجموع الطلبات',esc(sum)+' / ١١ · '+esc(bidProgress)+(s.phase==='bid'&&gap?' · ينقص '+gap:'')],
  ['tricks','اللمّات',esc(totalTricks)+' / ١٣ · لك '+ownTricks+' من طلب '+ownBid],
  ['goal','مرحلة اللعب · الفوز',phase+' · هدف ٤١ + شريك موجب']
 ];
 return '<aside class="syrian41-round-hud" role="group" aria-label="ملخص الجولة في الطرنيب السوري 41">'+
 tiles.map(([key,label,value])=>'<span data-syrian41-hud="'+key+'"><small>'+label+'</small><strong>'+value+'</strong></span>').join('')+
 '</aside>';
}
const api={render};root.Syrian41Hud=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/views/expanded.js */
(function(root){'use strict';
const supported=['auction','baloot','penalties','rummy','concan','oono','tonj','deal','dama','backgammon','race','ronda'];
const phases={auction:'المزايدة',dash:'إعلان الداش',estimate:'توقّع لماتك',trump:'اختيار الطرنيب',buy:'شراء اللعب',confirm:'تثبيت الشراء',double:'المضاعفة',declare:'الإعلانات',exchange:'تبادل ثلاث أوراق',draw:'اسحب لتبدأ دورك',meld:'نزّل أو ركّب ثم ارمِ',discardFirst:'ارمِ الورقة الزائدة',offer:'الورقة المعروضة',discard:'اختار ورقة للرمي',color:'اختار اللون',respond:'ردّ على الطلب',placePayment:'اختر لون الأرض التي استلمتها',pay:'ادفع من ممتلكاتك',action:'حتى ثلاث حركات',roll:'ارمِ النرد',move:'اختار حركة',play:'اللعب',collect:'جمع اللمة',over:'انتهت المباراة',roundEnd:'انتهت الجولة'};
function penaltyDoublePhase(s){return s.kind==='penalties'&&s.variant==='bent'&&s.phase==='declare';}
function penaltyDoubleEligible(c){return c.id==='S12'||c.id==='D10';}
function penaltyDoubleSeat(s,p,card,esc,name){
 if(s.kind!=='penalties'||s.variant!=='bent')return '';
 // This engine exposes declarations in s.doubles. Never read a private hand
 // to draw another player's announced card, or invent an undisclosed double.
 const own=Object.entries(s.doubles||{}).filter(([id,owner])=>
  owner===p&&(id==='S12'||id==='D10'));
 if(!own.length)return '';
 return '<div class="card-seat-doubles" data-card-doubles-seat="'+p+
  '" role="group" aria-label="'+esc(name(p))+': أوراق مدبلة">'+
  own.map(([id])=>card({id,s:id[0],r:Number(id.slice(1))},{disabled:true,doubled:true,
   attr:'data-doubled-card="'+id+'" data-double-owner="'+p+'"'})).join('')+
  '</div>';
}
function penaltyDoubleTurn(s,p){
 if(!penaltyDoublePhase(s))return '';
 const message=s.turn===p?'يدبّل الآن':p<(s.declared||0)?'أنهى دوره':'بانتظار دوره';
 return '<span class="card-double-turn-chip '+(s.turn===p?'card-double-active':'')+
  '" data-card-double-turn-seat="'+p+'">'+message+'</span>';
}
function playerProgress(s,p,E,seatCounter){
 if(!Array.isArray(s.taken)){
  if(s.kind==='race'){
   const arrived=s.positions[p].filter(r=>s.jack?r>=E.home(s):r===E.finish(s)).length;
   return seatCounter(p,s.jack?'قطع آمنة':'قطع وصلت',arrived);
  }
  if(s.kind==='dama')return seatCounter(p,'أحجار',s.board.filter(piece=>piece?.p===p).length);
  if(s.hands?.[p])return seatCounter(p,'أوراق',s.hands[p].length);
  if(s.off)return seatCounter(p,'خارج اللوح',s.off[p]);
  if(s.stocks?.[p])return seatCounter(p,'أوراق المخزون',s.stocks[p].length);
  return '';
 }
 const team=s.kind==='baloot'||(s.kind==='auction'&&s.partner);
 const taken=s.kind==='baloot'?s.taken[p%2]:team?s.taken.reduce((sum,n,i)=>i%2===p%2?sum+n:sum,0):s.taken[p];
 if(!Number.isInteger(taken))return '';
 const exact=s.variant==='estimation';
 const hasContract=s.kind==='auction'&&Number.isInteger(s.bidder)&&(team?p%2===s.bidder%2:p===s.bidder);
 const bid=exact?s.bids[p]:hasContract?s.bid:null;
 const target=Number.isInteger(bid)&&bid>=(exact?0:1)?bid:null;
 const finished=['roundEnd','over'].includes(s.phase);
 const met=target!==null&&(exact?finished&&taken===target:taken>=target);
 const label=team?'أكلات الفريق':'أكلات';
 // Team-level result remains the primary value; the extra line counts only
 // tricks actually won by this seat. Old Baloot saves without personalTaken
 // continue to show the truthful team number rather than fabricated totals.
 const own=team?(s.kind==='baloot'?s.personalTaken?.[p]:s.taken[p]):null;
 const extra=Number.isInteger(own)&&own>=0?{label:'أكلاتي',value:own}:null;
 return seatCounter(p,target===null?label:label+' / طلب',target===null?taken:`${taken} / ${target}`,met,extra);
}
function render(s,h){const {esc,name,card,E,selection,tableHandAttrs,seatCounter,cardBackFan,trixSeatHandBadge,lastTrickPanel,approvedTurnRing}=h,C=root.Cards,sel=Array.isArray(selection)?selection:[];
 const btn=(label,attr,disabled=false,cls='ghost')=>`<button class="${cls}" ${attr} ${disabled?'disabled':''}>${esc(label)}</button>`;
 const cards=(a,interactive=false,ownHand=false)=>`<div class="more-cards" ${ownHand?tableHandAttrs():''}>${(a||[]).map(c=>card(c,{disabled:!interactive||s.turn!==0,selected:sel.includes(c.id)||selection===c.id,attr:interactive?`data-more-card="${c.id}"`:''})).join('')}</div>`;
 const ludoSeats=s.kind==='race'&&!s.jack&&s.players===2?[0,2]:s.kind==='race'&&!s.jack&&s.players===3?[0,1,2]:[0,1,2,3];
 const players=(s.hands||s.positions||Array.from({length:2})).map((a,p)=>s.kind==='race'&&!s.jack&&!ludoSeats.includes(p)?'':`<div class="seat-chip ${p===s.turn?'current':''}"><i class="pawn pawn-${p}">${p+1}</i><b${approvedTurnRing(s,p)?' class="approved-timed-name"':''}>${esc(name(p))}${p===2&&s.partner?' · شريكك':''}${approvedTurnRing(s,p)}</b>${playerProgress(s,p,E,seatCounter)}${trixSeatHandBadge(s,p)}${penaltyDoubleTurn(s,p)}${penaltyDoubleSeat(s,p,card,esc,name)}${cardBackFan(s,p)}</div>`).join('');
 let options=s.turn===0?(E.choices?.(s,0)||[]):[];
 if(s.phase!=='placePayment'&&typeof selection==='string'&&['deal','race'].includes(s.kind)){options=options.filter(x=>!x.id.includes(':')||x.id.split(':').includes(selection));}
 const choices=()=>`<div class="action-grid" aria-label="الحركات المتاحة">${options.map(x=>btn(x.label,`data-game-choice="${esc(x.id)}"`,false,'choice-button')).join('')}</div>`;
 const own=(interactive=true)=>`<div class="hand-label">أوراقك${s.kind==='rummy'?' · اضغط لاختيار عدة أوراق':''}</div>${cards(s.hands?.[0],interactive,true)}`;
 let body='';
 if(['auction','baloot','penalties'].includes(s.kind)){
  body=`${lastTrickPanel(s)}<div class="more-felt">${s.offer?`<div class="offer-card"><span>المعروضة</span>${card(s.offer,{disabled:true})}</div>`:''}<div class="trick-row">${(s.trick||[]).map(x=>`<div>${card(x.card,{disabled:true})}<small>${esc(name(x.p))}</small></div>`).join('')||'<span class="felt-emblem">♠</span>'}</div><p>${s.mode?esc(({sun:'صن',hukm:'حكم',tito:'تيتو'})[s.mode]||s.mode):''} ${s.trump?'الطرنيب '+C.symbol[s.trump]:''}${s.bid?' · الطلب '+s.bid:''}${s.multiplier?' · المضاعفة '+s.multiplier:''}</p></div>`;
  if(s.kind==='penalties'&&s.turn===0){
   if(s.phase==='exchange')body+=`<p class="penalty-exchange-hint" role="note">اختار ثلاث أوراق من يدك ثم أكّد التبادل.</p>${btn('بادل الأوراق الثلاث','data-more-action="exchange"',sel.length!==3,'primary')}`;
   if(penaltyDoublePhase(s)){
    const selected=sel.filter(id=>s.hands[0].some(c=>c.id===id&&penaltyDoubleEligible(c)));
    const minus=sel.includes('__minus__');
    body+=`<div class="card-double-controls" data-penalty-double-stage="true" role="group" aria-label="مرحلة التدبيل">
      <strong class="card-double-selection-count" data-penalty-selected-count="${selected.length}" aria-live="polite">${selected.length} ×٢</strong>
      <button class="ghost card-double-minus" data-penalty-minus="1" aria-pressed="${minus}">مينس${minus?' ✓':''}</button>
      ${btn(selected.length?'تأكيد تدبيل '+selected.length+' ورقة':'كمّل بدون تدبيل','data-more-action="penalty-declare"',false,'primary card-double-confirm')}
     </div>`;
   }
  }
  const penaltyDeclaring=penaltyDoublePhase(s)&&s.turn===0;
  body+=choices()+`<div class="hand-label">أوراقك</div><div class="more-cards${penaltyDeclaring?' penalty-doubling-hand':''}" ${penaltyDeclaring?'data-penalty-doubling-hand ':''}${tableHandAttrs(penaltyDeclaring?'أوراقك أثناء التدبيل':undefined)}>${(s.hands[0]||[]).map(c=>{
   const eligible=penaltyDeclaring&&penaltyDoubleEligible(c);
   const revealed=s.kind==='penalties'&&s.variant==='bent'&&Object.hasOwn(s.doubles||{},c.id);
   const disabled=s.turn!==0||(penaltyDeclaring?!eligible:!(s.kind==='penalties'&&s.phase==='exchange')&&!(E.legal?.(s,0)||[]).includes(c.id));
   const attr=eligible?`data-penalty-double-card="${c.id}" aria-pressed="${sel.includes(c.id)}"`:
    s.kind==='penalties'&&s.phase==='exchange'?`data-more-card="${c.id}"`:`data-card="${c.id}"`;
   return card(c,{selected:eligible&&sel.includes(c.id)||!penaltyDeclaring&&sel.includes(c.id),
    doubleEligible:eligible,doubled:revealed,dim:penaltyDeclaring&&!eligible,disabled,attr,
    style:penaltyDeclaring||revealed?'--angle:0deg':undefined});
  }).join('')}</div>`;
 }else if(s.kind==='rummy'){
  body=`<div class="rummy-top"><div><h2>مجموعات الطاولة</h2><p>الافتتاح ${s.variant==='banakil'?'دون حد نقاط':(E.thresholdFor?E.thresholdFor(s,0):s.threshold)+' نقطة'} · ${s.opened[0]?'نزّلت افتتاحك':'لم تفتتح بعد'}${s.mustMeld?' · أخذت من النار: نزّل مجموعة قبل الرمي':''}</p></div><div class="stock-summary"><span>الكومة ${s.stock.length}</span>${s.discard.length?card(s.discard.at(-1),{disabled:true}):'<span class="empty-pile">النار</span>'}</div></div>${s.variant==='concan'&&s.concanDeclared?.[0]&&!s.opened[0]?'<p class="rummy-concan-commitment" role="status">أعلنت تجميع الكونكان. لا يمكن تنزيل مجموعات عادية الآن: أكمل تسلسلاً من ١٠ ورقات ومجموعة من ٤، أو تسلسلاً من ١١ ومجموعة من ٣.</p>':''}<div class="meld-grid">${s.melds.map((g,i)=>`<div class="meld-group"><small>${esc(name(g.owner))} · مجموعة ${i+1}</small>${cards(g.cards)}${s.turn===0&&s.phase==='meld'&&s.opened[0]?btn('ركّب المختار هنا',`data-more-extend="${i}"`,!sel.length)+g.cards.filter(c=>E.wild(s,c)).map(c=>btn('استبدل الجوكر',`data-more-replace="${i}" data-joker="${c.id}"`,!sel.length)).join(''):''}</div>`).join('')||'<p class="muted">المجموعات التي تنزّلها أنت والخصوم تظهر هنا.</p>'}</div>${s.pending.length?`<div class="pending-melds"><h3>افتتاحك قبل التثبيت · ${s.pending.reduce((n,g)=>n+g.model.value,0)} نقطة</h3>${s.pending.map(g=>cards(g.cards)).join('')}</div>`:''}${choices()}${own()}<div class="sol-controls">${btn('نزّل المختار كمجموعة','data-more-action="stage"',s.turn!==0||s.phase!=='meld'||sel.length<3,'primary')}${btn('ارمِ الورقة المختارة','data-more-action="rummy-discard"',s.turn!==0||!['meld','discardFirst'].includes(s.phase)||sel.length!==1||s.pending.length||s.mustMeld&&!s.melded)}${btn('ألغِ الاختيار','data-action="clear-selection"')}</div>`;
 }else if(s.kind==='concan'){
  body=`<div class="more-felt"><h3>مجموعات ${esc(name(1))}</h3>${s.melds[1].map(g=>cards(g)).join('')}<div class="offer-card"><span>المعروضة · ${s.stock.length} في الكومة</span>${s.offer?card(s.offer,{disabled:true}):'—'}</div></div><h3>مجموعاتك · ${s.melds[0].flat().length} / 11</h3><div class="meld-grid">${s.melds[0].map(g=>cards(g)).join('')}</div>${own(false)}<p>اختار ترتيبًا قانونيًا لضمّ المعروضة، أو اتركها إن أمكن.</p>${choices()}`;
 }else if(s.kind==='oono'){
  const uno=(c,live=false)=>`<button class="uno-card uno-${c.color}" ${live?`data-card="${c.id}"`:''} ${!live||!E.legal(s,0).includes(c.id)?'disabled':''} aria-label="${esc((E.names[c.color]||'متعدد')+' '+(E.labels[c.value]||c.value))}"><small>${esc(E.names[c.color]||'ألوان')}</small><b>${esc(E.labels[c.value]||c.value)}</b></button>`;
  body=`<div class="more-felt uno-center">${uno(s.discard.at(-1))}<div><h2>اللون الحالي: ${esc(E.names[s.color])}</h2><p>${s.direction===1?'←':'→'} اتجاه اللعب · الكومة ${s.stock.length}</p>${s.debt?`<strong>عقوبة معلّقة: ${s.debt} أوراق</strong>`:''}${s.vulnerable!==null?'<p>لاعب لم يعلن أونو؛ التحدي متاح قبل الحركة التالية.</p>':''}</div></div>${choices()}<div class="hand-label">أوراقك · أعلن أونو قبل رمي الورقة قبل الأخيرة</div><div class="more-cards" ${tableHandAttrs()}>${s.hands[0].map(c=>uno(c,true)).join('')}</div>`;
 }else if(s.kind==='tonj'){
  const pile=(a,title)=>`<div class="tonj-pile"><small>${esc(title)} · ${a.length}</small>${a.length?card(a.at(-1),{disabled:true}):'<span class="empty-pile">·</span>'}</div>`;
  body=`<div class="tonj-reserves">${[1,0].map(p=>`<div><h3>${esc(name(p))} · كومة ${s.stocks[p].length}</h3><div class="more-cards">${pile(s.reserves[p],'الاحتياط')}${pile(s.wastes[p],'النار')}${pile(s.exposed[p]?[s.exposed[p]]:[],'المكشوفة')}</div></div>`).join('')}</div><h3>الأساسات المشتركة · A إلى K</h3><div class="tonj-row">${s.foundations.map((a,i)=>pile(a,'أساس '+(i+1))).join('')}</div><h3>البيوت · لونان متعاكسان نزولًا</h3><div class="tonj-row">${s.houses.map((a,i)=>pile(a,'بيت '+(i+1))).join('')}</div>${s.turn===1&&!s.interruptLocked?btn('طنج · اقطع دور الخصم','data-more-action="tonj-interrupt"',false,'primary'):''}${choices()}`;
 }else if(s.kind==='deal'){
  const dc=(c)=>`<button class="deal-card ${selection===c.id?'selected-deal':''}" data-more-card="${c.id}" ${s.turn!==0?'disabled':''}><span>${esc(c.type==='property'?'عقار':c.type==='money'?'نقد':c.type==='rent'?'إيجار':'أكشن')}</span><b>${esc(c.label)}</b><small>${c.value} مليون</small></button>`;
  body=`${Number.isInteger(s.dealer)?`<p class="deal-bank-turn">${s.variant==='bank'?'بنك الحظ':'مونوبو ديل'} · الموزّع ${esc(name(s.dealer))} · البداية من يمين الموزّع · عكس عقارب الساعة</p>`:''}${s.phase==='draw'&&s.turn===0?choices():''}<div class="property-tables">${s.plots.map((plots,p)=>`<section class="property-player ${p===s.actor?'active-property':''}"><h3>${esc(name(p))} <small>بنك ${s.banks[p].reduce((n,c)=>n+c.value,0)} مليون · ${E.complete(s,p)} مجموعات</small></h3><div class="property-groups">${Object.entries(plots).filter(([,a])=>a.length).map(([color,a])=>`<div class="property-set color-${color} ${E.full(s,p,color)?'full-set':''}"><b>${esc(E.meta[color].name)} ${a.length}/${E.meta[color].need}</b>${a.map(c=>`<small>${esc(c.label)}</small>`).join('')}${s.buildings[p][color].map(c=>`<small>⌂ ${esc(c.label)}</small>`).join('')}<em>إيجار ${E.rent(s,p,color)}</em></div>`).join('')||'<span class="muted">لم يضع عقارات بعد</span>'}</div></section>`).join('')}</div>${s.pending?`<p class="request-banner">طلب من ${esc(name(s.actor))} إلى ${esc(name(s.pending.target))}${s.pending.amount?' · '+s.pending.amount+' مليون':''}${s.phase==='pay'?' · الباقي '+Math.max(0,s.pending.remaining):''}${s.pending.cancelled?' · ملغى، يمكن الرد بلا!':''}</p>`:`<p>المتبقي ${s.left??3} حركات · اسحب ثم العب بطاقاتك.</p>`}<div class="hand-label">بطاقاتك · اختار بطاقة لتصفية حركاتها</div><div class="more-cards" ${tableHandAttrs()}>${s.hands[0].map(dc).join('')}</div>${typeof selection==='string'?btn('اعرض جميع الحركات','data-action="clear-selection"'):''}${s.phase==='draw'&&s.turn===0?'':choices()}`;
 }else if(s.kind==='dama'){
  const legal=E.choices(s,0),from=typeof selection==='number'?selection:null,targets=legal.filter(m=>m.from===from);body=`<div class="dama-layout"><div class="dama-board" dir="ltr">${s.board.map((c,i)=>`<button class="dama-square ${(Math.floor(i/8)+i)%2?'dark':'light'} ${from===i?'selected-square':''} ${targets.some(m=>m.path.at(-1)===i)?'legal-square':''}" data-dama-square="${i}" aria-label="مربع ${i+1}${c?' · '+name(c.p)+(c.king?' دام':' حجر'):''}"><small>${i+1}</small>${c?`<span class="dama-stone stone-${c.p}">${c.king?'♛':''}</span>`:''}</button>`).join('')}</div><aside><h2>الأخذ الأكبر إلزامي</h2><p>اضغط حجرك ثم الوجهة المضيئة. إن تعددت طرق الأخذ، اختار مسارًا أدناه.</p><p>أحجارك ${s.board.filter(c=>c?.p===0).length} · الخصم ${s.board.filter(c=>c?.p===1).length}</p>${from!==null?`<div class="action-grid">${targets.map(x=>btn(x.label,`data-game-choice="${x.id}"`)).join('')}</div>`:''}</aside></div>`;
 }else if(s.kind==='backgammon'){
  const point=i=>`<div class="bg-point ${i%2?'ochre':'wine'}"><b>${i+1}</b><div class="checker-stack">${s.points[i].slice(-5).map(p=>`<i class="dama-stone stone-${p}"></i>`).join('')}${s.points[i].length>5?`<strong>${s.points[i].length}</strong>`:''}</div>${new Set(s.points[i]).size>1?'<span class="pin-label">محبوس</span>':''}</div>`;
  body=`${['shesh','mahbooseh','tawla31'].includes(s.variant)&&s.openingRolls?.length?`<p class="${s.variant==='tawla31'?'tawla31-opening':s.variant==='shesh'?'shesh-opening':'mahbooseh-opening'}">البداية: ${esc(name(s.startTurn))} · قرعة النرد ${s.openingRolls.map(pair=>pair.join(' : ')).join(' ← ')}</p>`:''}<div class="bg-board" dir="ltr"><div class="bg-row">${Array.from({length:12},(_,i)=>point(23-i)).join('')}</div><div class="bg-bar"><span>البار: أنت ${s.bar[0]} · الخصم ${s.bar[1]}</span><span>النرد: ${s.dice.join(' · ')||'—'} · المتبقي ${s.remaining.join(' · ')||'—'}</span><span>خارج اللوح: أنت ${s.off[0]} · الخصم ${s.off[1]}</span></div><div class="bg-row bottom">${Array.from({length:12},(_,i)=>point(i)).join('')}</div></div><p>مسارك: ${Array.from({length:4},(_,i)=>E.index(s,0,i*6)+1).join(' ← ')} ← إخراج. استعمل كل النرد الممكن.</p>${choices()}`;
 }else if(s.kind==='race'){
  const L=E.size(s),pawn=(p,i)=>`<span class="race-pawn pawn-${p}" title="${esc(name(p))} · القطعة ${i+1}">${i+1}</span>`;
  const boardHTML=()=>{if(s.jack)return `<div class="race-board" dir="ltr">${Array.from({length:L},(_,n)=>{const angle=2*Math.PI*n/L+Math.PI/2,x=50+44*Math.cos(angle),y=50+44*Math.sin(angle);return `<div class="race-cell ${n%(L/4)===0?'race-start':''}" style="left:${x}%;top:${y}%"><small>${n+1}</small>${E.occupants(s,n).map(x=>pawn(x.p,x.i)).join('')}</div>`;}).join('')}<div class="race-center"><b>جاكارو</b><small>شراكة · ٨ قطع آمنة</small>${[0,1,2,3].map(p=>`<div class="race-yard"><b>${esc(name(p))}</b><span>البيت ${s.positions[p].map((r,i)=>r<0?pawn(p,i):'').join('')}</span><span>الأمان ${s.positions[p].map((r,i)=>r>=64?pawn(p,i)+`<small>${r-63}</small>`:'').join('')}</span></div>`).join('')}</div></div>`;
   const base=[[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0]],rotate=(xy,p)=>{let [x,y]=xy;while(p--)[x,y]=[14-y,x];return [x,y];},path=[0,1,2,3].flatMap(p=>base.map(xy=>rotate(xy,p))),pos=([x,y])=>`grid-column:${x+1};grid-row:${y+1};`;
   return `<div class="ludo-board" dir="ltr">${ludoSeats.map(p=>`<div class="ludo-yard yard-${p}" style="grid-column:${p===0||p===3?'1 / 7':'10 / 16'};grid-row:${p<2?'1 / 7':'10 / 16'}"><b>${esc(name(p))}</b><div>${s.positions[p].map((r,i)=>r===-1?pawn(p,i):'<i class="yard-empty"></i>').join('')}</div></div>`).join('')}${path.map((xy,n)=>`<div class="ludo-cell ${n%13===0?'ludo-start color-player-'+Math.floor(n/13):''}" style="${pos(xy)}"><small>${n%13===8?'★':n+1}</small>${E.occupants(s,n).map(x=>pawn(x.p,x.i)).join('')}</div>`).join('')}${[0,1,2,3].flatMap(p=>Array.from({length:6},(_,j)=>`<div class="ludo-cell color-player-${p}" style="${pos(rotate([j+1,7],p))}">${s.positions[p].map((r,i)=>r===51+j?pawn(p,i):'').join('')||'<small>↑</small>'}</div>`)).join('')}<div class="ludo-center" style="grid-column:8;grid-row:8">⌂</div></div>`;
  };
  body=`<div class="race-layout">${boardHTML()}<aside>${!s.jack?`<div class="game-mode-selector"><strong>${s.quick?'لودو سريع':'لودو عادي'}</strong><button class="ghost" data-ludo-mode="${s.quick?'normal':'quick'}">${s.quick?'التحويل إلى العادي':'اللعب السريع'}</button><div class="ludo-player-count" aria-label="عدد لاعبي لودو">${[2,3,4].map(n=>`<button class="ghost" data-ludo-players="${n}" ${n===(s.players||4)?'disabled':''}>${n} لاعبين</button>`).join('')}</div></div>`:''}<h2>${s.jack?'اختار ورقة وحركة':'ارمِ النرد ثم اختار قطعتك'}</h2>${!s.jack?`<div class="ludo-die">${s.dice||'⚄'}</div>`:''}<p>${s.last?esc(s.last.label):'كل قطعة تحمل رقمًا، وألوان اللاعبين ثابتة.'}</p>${s.jack?own():''}${typeof selection==='string'?btn('كل الأوراق','data-action="clear-selection"'):''}${choices()}</aside></div>`;
 }else if(s.kind==='ronda'){
  body=`<div class="more-felt"><h3>ورق الطاولة · الكومة ${s.stock.length}</h3>${cards(s.table)}<p>${s.last?'آخر حركة: '+name(s.last.p)+' لعب '+s.last.card.r+' '+C.symbol[s.last.card.s]+' · '+s.last.picked.length+' أوراق، مكافأة '+s.last.bonus:'طابق الرتبة لتأخذ معها الأرقام المتتابعة.'}</p></div><div class="ronda-score-summary" aria-label="حصيلة الروندا">${s.captured.map((a,p)=>`<span><b>${esc(name(p))}</b> · ${a.length} ورقة + ${s.bonus[p]} مكافآت</span>`).join('')}</div><div class="hand-label">أوراقك</div><div class="more-cards" ${tableHandAttrs()}>${s.hands[0].map(c=>card(c,{disabled:s.turn!==0||s.phase!=='play',attr:`data-card="${c.id}"`})).join('')}</div>`;
 }
 return `<div class="expanded-game"><div class="seat-row">${players}</div><div class="phase-banner" role="status"><b>${esc(phases[s.phase]||s.phase)}</b><span>${penaltyDoublePhase(s)?(s.turn===0?'دورك في التدبيل':esc(name(s.turn))+' يدبّل'):h.phaseMessage(s)}</span></div>${body}</div>`;
}
function click(d,s,h){const E=h.E,sel=h.selection,multi=Array.isArray(sel)?sel:[];
 if(d.gameChoice!==undefined){h.dispatch(()=>E.act(s,0,d.gameChoice));return true;}
 if(d.penaltyDoubleCard!==undefined){
  if(!penaltyDoublePhase(s)||s.turn!==0||
   !s.hands[0].some(c=>c.id===d.penaltyDoubleCard&&penaltyDoubleEligible(c)))return true;
  h.select(multi.includes(d.penaltyDoubleCard)?
   multi.filter(id=>id!==d.penaltyDoubleCard):[...multi,d.penaltyDoubleCard]);
  return true;
 }
 if(d.penaltyMinus!==undefined){
  if(!penaltyDoublePhase(s)||s.turn!==0)return true;
  h.select(multi.includes('__minus__')?multi.filter(id=>id!=='__minus__'):[...multi,'__minus__']);
  return true;
 }
 if(d.moreCard!==undefined){if(['rummy','penalties'].includes(s.kind))h.select(multi.includes(d.moreCard)?multi.filter(id=>id!==d.moreCard):[...multi,d.moreCard]);else h.select(sel===d.moreCard?null:d.moreCard);return true;}
 if(d.damaSquare!==undefined){if(s.phase!=='play'||s.turn!==0)return true;const i=+d.damaSquare,options=E.choices(s,0).filter(m=>m.from===sel&&m.path.at(-1)===i);if(options.length===1)h.dispatch(()=>E.act(s,0,options[0].id));else if(s.board[i]?.p===0)h.select(i);else if(options.length>1)h.toast('اختار مسار الأخذ من قائمة الحركات بجانب اللوح');return true;}
 if(d.moreExtend!==undefined){h.dispatch(()=>E.extension(s,0,+d.moreExtend,multi));return true;}
 if(d.moreReplace!==undefined){h.dispatch(()=>E.replace(s,0,+d.moreReplace,d.joker,multi));return true;}
 if(d.moreAction){h.dispatch(()=>{if(d.moreAction==='exchange')E.exchange(s,0,multi);if(d.moreAction==='penalty-declare')E.declare(s,0,multi.filter(id=>s.hands[0].some(c=>c.id===id&&penaltyDoubleEligible(c))),multi.includes('__minus__'));if(d.moreAction==='tonj-interrupt')E.interrupt(s,0);if(d.moreAction==='stage')E.stage(s,0,multi);if(d.moreAction==='rummy-discard')E.discard(s,0,multi[0]);});return true;}return false;
}
root.MoreViews={supported,render,click};
})(globalThis);

;
/* SOURCE src/catalog.js */
(function(root){
const rows=[
['tarneeb','طرنيب','ورق','♠','tarneeb','شراكة • ٣١ / ٤١ / ٦١ نقطة'],
['syrian','طرنيب سوري ٤١','ورق','♠','individual','شراكة • مزايدة'],
['400','٤٠٠','ورق','♥','individual','شراكة • طلبات فردية'],
['trix-complex','تركس كمبلكس','ورق','K','trix','٤ ممالك • كمبلكس وتركس'],
['trix-complex-partner','تركس كمبلكس شراكة','ورق','K','trix','فريقان • ٤ ممالك'],
['trix-partner','تركس شراكة','ورق','Q','trix','فريقان • ٥ طلبات'],
['trix','تركس','ورق','Q','trix','٤ لاعبين • ٥ طلبات'],
['hand','هاند','ورق','J','rummy','تركيب مجموعات'],
['hand-partner','هاند شراكة','ورق','J','rummy','مجموعات • شراكة'],
['hand-saudi','هاند سعودي','ورق','J','rummy','قواعد الهاند السعودي'],
['hand-saudi-partner','هاند سعودي شراكة','ورق','J','rummy','هاند سعودي • فريقان'],
['banakil','بناكل','ورق','♣','rummy','ورق • تركيب'],
['complex-cc','كمبلكس سي سي','ورق','Q','trix','كمبلكس • قواعد سي سي'],
['cc-partner','سي سي شراكة','ورق','Q','trix','سي سي • فريقان'],
['kasra','كسرة','ورق','♠','trix','ورق • تحدي'],
['kasra-partner','كسرة شراكة','ورق','♠','trix','كسرة • فريقان'],
['kout4','كوت بو أربعة','ورق','♣','auction','٤ لاعبين • مزايدة'],
['kout6','كوت بو ستة','ورق','♣','auction','٦ لاعبين • مزايدة'],
['baloot','بلوت','ورق','A','baloot','صن وحكم • شراكة'],
['leekha','ليخة','ورق','♥','penalties','تجنب النقاط'],
['bent','بنت السبيت','ورق','Q','penalties','تجنب بنت السبيت'],
['basra','بصرة','ورق','♦','basra','جمع ورق الطاولة'],
['egyptian','طرنيب مصري','ورق','♠','auction','طلبات • أنواع الطرنيب'],
['estimation','استيميشن','ورق','♠','auction','توقع عدد اللمات'],
['jackaroo','جاكارو','طاولة','◉','race','كرات وورق • شراكة'],
['jackaroo-complex','جاكارو كمبلكس','طاولة','◉','race','جاكارو • قواعد موسعة'],
['dama','داما','طاولة','●','dama','أحجار • استراتيجية'],
['tonj','تونج','ورق','♣','tonj','تركيب • مجموعات'],
['concan','كونكان','ورق','♣','rummy','٥ جولات • نسخة تجريبية'],
['domino','دومينو','طاولة','⚄','domino','أنت والكمبيوتر • ١٠٠ نقطة'],
['domino-partner','دومينو شراكة','طاولة','⚄','domino','٤ لاعبين • فريقان'],
['ronda','روندة','ورق','♦','ronda','جمع الورق'],
['saudi-deal','سعودي ديل','ورق','▤','deal','مجموعات وممتلكات'],
['monopo-deal','مونوبو ديل','ورق','▤','deal','مجموعات وممتلكات'],
['oono','أونو','ورق','8','oono','ألوان • تخلص من الورق'],
['chess','شطرنج','طاولة','♞','chess','أنت والأبيض • ضد الكمبيوتر'],
['ludo','لودو','طاولة','⚅','race','سباق القطع • عادي وسريع • ٢–٤ لاعبين'],
['bank','بنك الحظ','ورق','⌂','deal','بطاقات أملاك • أكشاك وقهاوي'],
['mahbooseh','محبوسة','طاولة','●','backgammon','طاولة • حبس الأحجار'],
['tawla31','طاولة ٣١','طاولة','⚂','backgammon','نرد وأحجار'],
['oldmaid','الشايب','ورق','K','oldmaid','٤٩ ورقة • خمس جولات • اسحب من السابق'],
['shesh','شيش بيش','طاولة','⚄','backgammon','نرد • إخراج الأحجار'],
['sevens','سبعة الديمن','ورق','7','sevens','ابدأ بسبعة الديناري • ٥٠٠ نقطة'],
['batak','باتاك','ورق','♠','auction','طلبات • لمات'],
['tito','تيتو','ورق','♦','baloot','ورق • تحدي'],
['solitaire','سوليتير','فردي','A','solitaire','كلوندايك • سحب ثلاث أوراق'],
['oono-plus','أونو بلس','ورق','+4','oono','ألوان • قواعد إضافية'],
['spider','سوليتير العنكبوت','فردي','♠','spider','ثماني سلاسل كاملة'],
['snakes','الحية والسلم','طاولة','↗','snakes','٤ لاعبين • سباق إلى ١٠٠'],
['mines','كاسحة الألغام','فردي','✧','mines','٩ × ٩ • ١٠ ألغام']
];
const readyRules={
"complex-cc":"كمبلكس فقط في كل مملكة: شيخ الكبة −٧٥، كل بنت −٢٥، كل ديناري −١٠، وكل لمة −١٥. لا طلبة تركيب تركس. التدبيل متاح. أربع ممالك، والأعلى يفوز.",
"cc-partner":"نفس كمبلكس سي سي بأربع ممالك وكمبلكس فقط، وتجمع نقاط الشريكين المتقابلين. أعلى فريق يفوز.",
"kasra":"أربع ممالك، لكل منها كمبلكس وطرنيب وآخر لطشتين وتركس. الطرنيب يختاره صاحب المملكة، وكل لمة +١٠. في آخر لطشتين: اللمة ١٢ −٦٠ واللمة ١٣ −٧٠. قواعد الكمبلكس والتركيب مثل تركس. أعلى مجموع يفوز.",
"kasra-partner":"كسرة بشراكة المتقابلين: أربع ممالك، كمبلكس وطرنيب وآخر لطشتين وتركس. كل لمة طرنيب +١٠، وآخر لطشتين −٦٠ و−٧٠. تجمع نقاط الفريقين.",
"penalties":"ابدأ بتبادل ثلاث أوراق، يمينًا ويسارًا بالتناوب بين الجولات. اتبع النوع. بنت البستوني ١٣، وعشرة الديناري ١٠، والكبة ١ لكل ورقة. الليخة شراكة وتلزمك رمي إحدى الورقتين الخاصتين عند فقد النوع إن كانت معك؛ تنتهي عند بلوغ لاعب ١٠١ والأقل مجموعًا يفوز. بنت السبيت فردية إلى ١٥١، وعند تعادل الأقل تستمر جولة جديدة: يمكن تدبيل الورقتين وإعلان مينس؛ تدبيلهما معًا يضاعف الكبة. بدون لمات −١٠، أو −٢٠ بإعلان مينس؛ الإعلان يضاعف العقوبات.",
"auction":"اتبع النوع، والطرنيب أعلى. كوت ٤/٦: تسع أوراق لكل لاعب مع جوكرين، مزايدة من ٥ إلى ٩؛ الأحمر ثم آس الطرنيب ثم الأسود ثم بقية الطرنيب. قيود بدء الجوكر مطبقة. الطلب الناجح يكسب قيمته، والفاشل يعطي الخصم ضعفها؛ ٩ بقيمة ٣٦، والفوز ١٠١ أو ٥١ مقابل صفر. المصري: مزايدة بالنوع من ٧، بقيم ظاهرة ١–٧، مع مضاعفات القسمة والآوت أوف كول. استيميشن: ١٨ جولة، ١٣ مزايدة ثم خمس جولات ثابتة؛ توقّع لماتك بدقة مع داش وريسك، وأعلى رصيد يفوز. باتاك إيهالي فردية من خمس جولات افتراضيًا؛ أعلى مزايدة من ٥ إلى ١٣، وعند أربع تمريرات متتالية يُجبر الموزّع على طلب ٤، ولا يعود من قال باس للمزايدة؛ اتبع النوع وتجاوز الورقة إن استطعت، ثم اقطع إن فقدته. النجاح بعشر نقاط لكل لمة والفشل بخصم عشرة أضعاف الطلب.",
"baloot":"٣٢ ورقة، شراء صن أو حكم بعد توزيع خمس أوراق، ثم تكملة اليد إلى ثمانٍ. الشراء والمضاعفات والمشاريع تسبق اللعب. اتبع النوع، واقطع عند فقده في الحكم؛ الجاك ثم التسعة أقوى الحكم. المشاريع المتداخلة لا تجمع. المتعهد يحتاج تفوقًا في النقاط؛ الخسارة تعطي نقاط القسمة للخصم. الفوز في البلوت ١٥٢. تيتو هنا شراء إضافي يجعل ترتيب الحكم وقيمه ساريين في الأنواع الأربعة دون طرنيب، مع مشاريع التسعات والولاد، والفوز ٢٥٢. اقرأ الخيارات المعروضة لكل مرحلة؛ نسخة محلية ولا تشمل اللعب عبر الإنترنت.",
"rummy":"اسحب، نزّل أو ركّب، ثم ارمِ ورقة. المجموعة ثلاث أوراق أو أكثر: رتبة واحدة بأنواع مختلفة، أو تسلسل من نوع واحد؛ الجوكر بديل. الافتتاح ٥١ نقطة، وفي السعودي الفردي يرتفع إلى أكثر من آخر افتتاح؛ أما السعودي شراكة فيبدأ الفريق الأول من ٥١، ويجب أن يتجاوز افتتاح الفريق المقابل أعلى افتتاح للفريق الأول بنقطة. اختار أوراقك ثم نزّل كل مجموعة وثبّت الافتتاح. يمكنك تركيب أوراق على المجموعات واستبدال الجوكر بورقته؛ في مجموعة بثلاث أوراق منها جوكر تحتاج الطبيعيّتين الناقصتين. خمس جولات والأقل يفوز؛ الفائز −٣٠، واليد غير المفتوحة عقوبتها ١٠٠ نقطة. تنزيل اليد دفعة واحدة يضاعف الحساب. في الشراكة شريك الفائز صفر. البناكل: ١٨ ورقة لكل لاعب و١٩ للمبتدئ، ١٠٦ ورقات، وورقة ٢ بديل أيضًا؛ المجموعات المتساوية للثلاثات والآسات فقط، والتركيب على مجموعاتك أو شريكك دون الخصم. يمكنك سحب ورقة النار دون التزام بتنزيل فوري. بلا حد افتتاح، وأول فريق شراكة إلى ٢٢٢ أو فردي ١ ضد ١ إلى ١٥٠ يفوز. نقاط الأوراق: ٣–٦ نصف، ٧–K والآس نقطة، البنكل ٢، الجوكر ٤. نهاية هاند واحدة تمنح ٥١ إذا أنزل الخصم أو ١٠٢ إذا لم ينزل وفق النص العربي الرسمي، والنص الإنجليزي الرسمي متعارض في الحالة الأخيرة ويتطلب تحققًا إضافيًا.",
"concan":"كونكان تجريبية فردية من لاعبين إلى خمسة أو شراكة بأربعة لاعبين متقابلين، عبر خمس جولات: ١٠٦ أوراق، ١٤ لكل لاعب و١٥ للمبتدئ. اختر حد الافتتاح ٥١ أو ٧١ نقطة، ويشترط الافتتاح تسلسلاً. أعلن محاولة الكونكان في الجولة الخامسة؛ يمكن حينها السحب من النار دون تنزيل فوري. الكونكان تسلسل من ١٠ مع مجموعة من ٤، أو تسلسل من ١١ مع مجموعة من ٣. أكملها ثم ارمِ ورقتك الأخيرة. بعض الخيارات لم تُختبر بعد.",
"oono":"طابق اللون أو القيمة، أو العب تغيير لون. +٤ لا تلعب إذا كان معك اللون الحالي. اسحب ورقة واحدة؛ إن صلحت يمكنك لعبها أو الاحتفاظ بها والتمرير. أعلن أونو قبل رمي الورقة قبل الأخيرة؛ الخصم يستطيع معاقبة نسيان الإعلان بورقتين قبل حركته التالية. العكس والتخطي وعقوبات +٢/+٤ مطبقة. في بلس يمكن لعب +٤ فوق +٢ أو +٤، ولعب +٢ فوق +٢. أول من ينهي يده يفوز، وتطبق عقوبة الورقة الأخيرة. تبدأ الطاولة بورقة ملوّنة، رقمية أو ورقة أمر.",
"deal":"خمس بطاقات لكل لاعب. في دورك اسحب اثنتين، أو خمسًا إذا فرغت يدك، والعب حتى ثلاث بطاقات. اجمع ثلاث مجموعات أملاك مختلفة الألوان. يمكنك إيداع النقد والأكشن، وضع العقارات، تحصيل إيجار أو دين، المبادلة والاستحواذ. بطاقة لا! تلغي الطلب ويمكن الرد عليها بلا!. الدفع من البنك والعقارات المكشوفة فقط، دون فكة، ولا دفع من اليد. البيت ثم الفندق على مجموعة كاملة، عدا المحطات والخدمات. مضاعفة الإيجار تستهلك حركة إضافية لكل بطاقة. نهاية الدور حتى سبع بطاقات. السعودي والمونوبو بنفس قواعد هذه النسخة المحلية؛ بنك الحظ بنظام البطاقات، يبدأ اللاعب على يمين الموزّع باتجاه عكس عقارب الساعة. يبدأ كل لاعب بخمس أوراق، ثم يسحب ورقتين أو خمسًا إذا فرغت يده، ويمكنه لعب حتى ثلاث حركات. البناء كشك ثم قهوة على مجموعة مكتملة، باستثناء المطارات والميناء. البنك الخاص بخصمك سري المحتوى، لكن قيمة رصيده ظاهرة.",
"tonj":"تونج ثنائي بمجموعتين من الورق. احتياط ١٣ وكومة ٣٥ وأربعة بيوت لكل لاعب. الأساسات الثمانية مشتركة من A إلى K، والبيوت نزولًا بلونين متعاكسين. النقل إلى الأساسات إلزامي، والاحتياط أولًا. يمكنك وضع ورقة مجاورة من النوع نفسه على احتياط أو نار الخصم. املأ البيت الفارغ من الاحتياط قبل الكشف. اكشف من كومتك وانقل إن أمكن، أو ارمِ المكشوفة لإنهاء الدور. تُقلب النار عند نفاد الكومة. يفوز من يفرغ احتياطه وكومته وناره؛ البيوت مشتركة. تكرار وضعية الدور ثلاث مرات تعادل.",
"dama":"داما تركية على ٨×٨، ١٦ حجرًا لكل لاعب. الحجر يتحرك خانة للأمام أو الجانب؛ لا يتحرك للخلف. الأخذ قفزًا في هذه الاتجاهات، وإكمال أكبر عدد من الأخذ إلزامي. بلوغ الصف الأخير يرقّي إلى دام متحرك بأي مسافة مستقيمة. الدام يأخذ في الاتجاهات الأربعة دون عكس اتجاه الأخذ مباشرة. يفوز من يحرم الخصم من الأحجار أو الحركات. التعادل بتكرار الوضع ثلاثًا، أو ٨٠ نصف دور دون أخذ أو حركة حجر عادي، أو دام واحد لكل طرف.",
"backgammon":"حرك ١٥ حجرًا إلى ربعك الأخير ثم أخرجها كلها. الرقمان حركتان منفصلتان، والدبل أربع حركات؛ استعمل أكبر عدد ممكن، والأكبر عند تعذر استعمال الاثنين. الإخراج الزائد مسموح فقط من أبعد حجر. شيش بيش: قرعة البداية برمية واحدة لكل لاعب، والأعلى يبدأ وتُعاد عند التعادل. الحجر المنفرد للخصم يُضرب إلى البار، وإعادة إدخاله إلزامية قبل تحريك بقية الأحجار؛ حجران للخصم يغلقان النقطة. دبل النرد أربع خطوات، والإخراج داخل الربع الأخير غير إلزامي. محبوسة: قرعة البداية برمية واحدة لكل لاعب وتُعاد عند التعادل؛ الحركة في اتجاهين متعاكسين. لا ضرب للحجر، بل يُحبس تحت حجر الخصم ولا يتحرك حتى يغادر الخصم الخانة. لا يمكن إخراج أي حجر إذا كان حجر من أحجارك محبوسًا بالربع الأخير. مسك آخر حجر متبقٍ للخصم على خانة بدايته قبل مغادرتها ينهي المباراة بفوز الحابس فورًا. طاولة ٣١: قرعة البداية بنرد واحد لكل لاعب وتُعاد عند التعادل؛ البداية من ركنين متقابلين والحركة في الاتجاه نفسه، ولا ضرب للأحجار. يجب أن يصل حجر إلى جهة الخصم قبل تحرير أحجار البداية الأخرى، وحجر واحد للخصم يغلق الخانة. الدبل أربع خطوات، والإخراج من الربع الأخير بعد اجتماع كل الأحجار. مباراة واحدة بلا مكعب مضاعفة.",
"race":"لودو: أخرج القطعة بستة، ثم تقدّم بالنرد. الستة تمنح دورًا آخر، والثالثة المتتالية تلغي الرمية. الدخول للنهاية برمية دقيقة؛ لا أخذ على خانات البداية والنجوم، وقطعتان تمنعان تجاوز الخصم. في الوضع العادي يجب إنهاء الأحجار الأربعة للفوز. الوضع السريع يبدأ بحجر خارج القاعدة لكل لاعب، وأول من يدخل حجرًا إلى البيت يفوز. لودو تدعم ٢–٤ لاعبين دون شراكة. جاكارو: شراكة وأربع أوراق لكل لاعب. A يخرج أو يحرك ١/١١، K يخرج، ٤ يرجع أربعًا، ٧ يمكن تقسيمه على قطعتين، J يبدّل بقطعة خصم غير محمية. قطعة البداية والقطعة أمام أخرى من لونها محميتان؛ لا تجاوز لقطعتك. في الكمبلكس K يحرك ١٣ ويأخذ ما يمر عليه، و٥ تحرك أي لاعب غير محمي. عند وجود حجرين متتابعين وأحدهما على القاعدة، يمكن للشيخ أسره، كما يمكن لصاحب القاعدة إخراج حجر جديد مكانه. بعد إدخال قطعك الأربع تساعد شريكك. الفوز بثماني قطع آمنة، وترمي ورقة إذا لم توجد أي حركة.",
"ronda":"روندة ثنائية بأربعين ورقة: ١–٧ ثم ١٠–١٢. ثلاث أوراق لكل لاعب وأربع على الطاولة. طابق الرتبة لتأخذها ومعها الرتب التالية المتصلة؛ بعد ٧ يأتي ١٠. مطابقة آخر رمية بوحد +١، والثالثة بخمسة والرابعة بعشرة؛ في هذه النسخة تنتقل سلسلة الأخذ ومكافأتها للفائز الأخير. إفراغ الطاولة +١. آخر آخذ يجمع الباقي. النقاط هي عدد الورق والمكافآت؛ إذا كان آخر أخذ للموزع بـ١٢ يكسب ٥، وبـ١ يكسب الخصم ٥، وإن لم يكن آخر آخذ فالخصم ٥. قسمة واحدة؛ لا إعلانات أزواج أولية في هذه النسخة.",

 syrian:'كل لاعب يطلب لنفسه من ٢ إلى ١٣. إذا كان مجموع الطلبات أقل من ١١ تعاد القسمة. الطرنيب هو النوع الآخر من لون آخر ورقة موزعة، وهي مكشوفة. اتبع النوع إن توفر. تحقق طلبك لتكسب قيمته، وإلا تخصم منك. يفوز الفريق عند وصول أحد أفراده إلى ٤١ وشريكه فوق الصفر. إذا حقق الفريقان الشرط معًا تحسب تعادلًا.',
 '400':'الكبة طرنيب دائمًا. كل لاعب يطلب من ٢ إلى ١٣. الحد الأدنى الشخصي ٣ عند رصيد ٣٠، و٤ عند ٤٠، و٥ عند ٥٠؛ والحد الأدنى لمجموع الطلبات ١١ ثم ١٢ أو ١٣ أو ١٤ بحسب أعلى رصيد. دون الحد تعاد القسمة. قيمة طلب ٢–٤ كما هي؛ ٥–٨ مضاعفة؛ ٩ تساوي ٢٧؛ و١٠–١٣ تساوي ٤٠. عند رصيد ٣٠ فأكثر تصبح قيمة ٥ و٦ كما هي. تحقق طلبك لتكسب قيمته وإلا تخصم. الفوز: ٤١ لأحد الشريكين والآخر فوق الصفر؛ تحقق الفريقين معًا تعادل.',
 basra:'أنت والكمبيوتر، أربع أوراق لكل لاعب. طابق الرتبة أو مجموع الأرقام؛ الآس ١، والبنت والملك يؤخذان بمثلهما فقط. الولد و٧ الديناري يجمعان الطاولة. تؤخذ تلقائيًا أكبر مجموعة قانونية، وتظهر قبل التأكيد. إفراغ الطاولة باصرة +١٠ باستثناء الولد؛ ٧ الديناري يحتسب باصرة إن كان مجموع الأرقام ١٠ أو أقل. آخر آخذ يأخذ الباقي دون باصرة. الأغلبية ٣٠، وكل آس وولد ١، و٢ السنك ٢، و١٠ الديناري ٣. تعادل ٢٦–٢٦ يؤجل مكافأة الأغلبية فقط. أول رصيد منفرد عند ١٢١ يفوز.',
 spider:'العنكبوت بنوع واحد: ١٠ أعمدة و١٠٤ أوراق. انقل ورقة مكشوفة أو سلسلة متتابعة هابطة إلى ورقة أعلى بواحد، أو إلى عمود فارغ. الآس أدنى رتبة. السلسلة الكاملة من K إلى A تزال تلقائيًا؛ أكمل ثماني سلاسل للفوز. لديك خمسة توزيعات، ورقة لكل عمود؛ لا توزيع مع عمود فارغ. التراجع متاح دون حد ثابت لعدد الحركات، مع مراعاة مساحة الحفظ المحلية. يوجد تحدي تدريب محلي اختياري مدته عشر دقائق مع عداد وختام مبكر، ولا يمثل منافسة جواكر الرسمية أو احتساب نقاطها. التوزيعات عشوائية ولا نضمن قابلية كل توزيع للحل.',
 tarneeb:'فريقك أنت وليان. اختر عدد اللمات مباشرة من ٧ إلى ١٣، والطلب ١٣ هو الكبّوت. إذا مررت (باس)، تخرج من مزايدة هذه الجولة. صاحب أعلى طلب يختار الطرنيب ويبدأ. يمكنك الضغط على «قرعة الموزّع» لاختيار الموزّع الأول عشوائيًا قبل البدء، وإذا قال الجميع باس تُعاد التوزيعة تلقائيًا. اتبع نوع الورقة إن توفر. أعلى طرنيب يفوز وإلا أعلى ورقة من النوع المطلوب. النجاح يمنح عدد اللمات، والفشل يخصم الطلب ويمنح الخصم لماته. إذا جمع لاعب واحد اللمّات الـ١٣ بنفسه يحصل فريقه على ٢٦ نقطة، وإذا تقاسم الشريكان اللمّات الـ١٣ يحصل فريقهما على ١٦ نقطة، سواء كان الطلب ١٣ أو أقل. فشل طلب ١٣ يخصم ١٣ نقطة من فريق صاحب الطلب. الفوز عند ٣١ أو ٤١ أو ٦١ نقطة حسب إعداد المباراة.',
 trix:'أربع ممالك، وخمس طلبات لكل مملكة؛ في الكمبلكس طلبتان فقط. صاحب المملكة يختار الترتيب. شيخ الكبة −٧٥، كل بنت −٢٥، كل ديناري −١٠، كل لطش −١٥. الكمبلكس يجمع الأربع. يمكنك تدبيل الملك والبنات قبل اللعب. طلبة التركس تركيب من J حتى 2 وA؛ ترتيب النهاية يمنح ٢٠٠، ١٥٠، ١٠٠، ٥٠. أعلى مجموع يفوز. في الشراكة تجمع نقاطك ونقاط ليان.',
 domino:'سبعة أحجار لكل لاعب. يبدأ صاحب أعلى دبل به في أول جولة، ثم الفائز بالجولة السابقة. طابق أحد طرفي السلسلة. في اللعب الثنائي اسحب حتى تملك حجرًا صالحًا؛ في الشراكة مرر إن لم تستطع. نهاية اليد تكسبك نقاط أحجار الخصوم. عند الانغلاق يحسم أقل رصيد أحجار الجولة؛ التعادل بلا نقاط. الفوز عند ١٠٠. الشراكة هنا بقاعدة جمع أحجار الفريق المنافس.',
 sevens:'سبعة الديمن: أربعة لاعبين بشراكة المتقابلين و٣٢ ورقة من ٧ إلى الآس، ثماني ورقات لكل لاعب. تبدأ الجولة بمزايدة دبل/ثري، ثم يلعب حامل ٧ الديناري أولًا. رتّب تصاعديًا حتى الآس، واللعب إلزامي إن توفر؛ وإلا أعلن «جلى». أعلن «باقي ورقة» عند لعب الورقة قبل الأخيرة. يحتسب لفريق الفائز ما بيد الخصمين فقط: الآس ٢٠، الولد والبنت والشايب ١٠، والبقية صفر. إنهاء الجولة بورقة ٧ يمنح ٢٠٠ إضافية، ثم تطبّق المضاعفة. أول فريق يبلغ ٥٠٠ نقطة يفوز.',
 oldmaid:'أربع لاعبين و٤٩ ورقة من حزمة ٥٢ دون الجوكر؛ تزال ثلاث ورقات الملك (البستوني والديناري والسنك) ويبقى ملك الكبة وحده. يبدأ من يمين الموزّع بحصة ١٣ ورقة، والآخرون ١٢ لكل منهم. قبل البداية يستطيع كل لاعب اختيار الأزواج ذات الرتبة المتشابهة ورميها، ولو اختلف النوع، أو تمريرها دون إجبار. يسحب كل لاعب ورقة مخفية واحدة من اللاعب السابق في ترتيب الدور، ثم يطرح جميع الأزواج التي يختارها أو يمرر. الثالث الذي يفرغ يده ينهي الجولة ويبقى ملك الكبة عند الخاسر. خمس جولات، نقاط كل جولة بحسب ترتيب نفاد اليد: ٣٠٠، ١٥٠، ٧٥، ٢٥؛ يفوز أعلى مجموع بعد الجولة الخامسة.',
 chess:'تلعب بالأبيض ضد الكمبيوتر. اضغط القطعة ثم مربع الوجهة. التبييت والأخذ بالتجاوز والترقية والتعادل مفعلة. عند الترقية اختر القطعة. تنتهي المباراة بكش مات أو التعادل وفق قوانين الشطرنج. الخصم محرك محلي بسيط مناسب للتجربة.',
 mines:'افتح المربعات دون لمس الألغام. الرقم يبين عدد الألغام في المربعات الثمانية المجاورة. الزر الأيمن يضع علمًا، أو فعّل وضع الأعلام. أول فتحة والمنطقة المحيطة آمنة. اكشف كل المربعات الآمنة لتفوز.',
 snakes:'في النمط الكلاسيكي، ارمِ النرد وحاول الوصول إلى ١٠٠، مع سلالم تصعد وثعابين تهبط. يتطلب هذا الإصدار رمية دقيقة للوصول إلى ١٠٠. يوجد نمط تدريب محلي مستوحى من جواكر بلاعبين أو أربعة، ويضيف عقبات الشوك والفخ والدافع وبطاقات التقدم والدرع والمضاعفة والعاصفة والتراجع والتبديل والزر الأحمر. يمكن استخدام بطاقة واحدة قبل رمي النرد، ولا تحمل أكثر من واحدة. أماكن البطاقات والعقبات تدريبية وليست خريطة جواكر الرسمية؛ قواعد تحديد أول لاعب، بعض تأثيرات البطاقات، وخريطة اللوح لم تُعتمد من جواكر بالكامل.',
 solitaire:'كلوندايك بسحب ثلاث أوراق وإعادة تدوير غير محدودة. انقل الورق نزولًا بألوان متعاكسة. الأعمدة الفارغة للملك فقط. ابنِ الأساسات من الآس حتى الملك من النوع نفسه. اضغط الورقة أو بداية التسلسل ثم الوجهة. يمكنك التراجع. توزيع عشوائي؛ بعض التوزيعات غير قابلة للحل.'
};
root.Catalog=rows.map((r,i)=>({id:r[0],name:r[1],category:r[2],symbol:r[3],engine:r[4],subtitle:r[5],index:i+1,status:r[4]?'ready':'planned',rules:readyRules[r[0]]||readyRules[r[4]]||'هذه اللعبة ضمن نطاق المشروع. لم يكتمل محرك قواعدها واختبارها بعد، ولذلك ليست متاحة للعب في هذا الإصدار.'}));
if(typeof module!=='undefined')module.exports=root.Catalog;
})(globalThis);
