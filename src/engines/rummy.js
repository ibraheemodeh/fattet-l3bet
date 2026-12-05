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
