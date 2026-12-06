(function(root) {
'use strict';
const suits=['S','H','D','C'];
const symbol={S:'♠',H:'♥',D:'♦',C:'♣',R:'★',B:'★',N:'∅'};
const suitName={S:'بستوني',H:'كبة',D:'ديناري',C:'سنك',R:'جوكر أحمر',B:'جوكر أسود',N:'بدون طرنيب'};
const label=c=>c.joker||['R','B'].includes(c.s)?'★':c.ronda?String(c.r):({11:'J',12:'Q',13:'K',14:'A'}[c.r]||String(c.r));
function shuffle(a,rand=Math.random){
 if(typeof rand!=='function')throw Error('مولد خلط الأوراق غير صالح');
 a=[...a];
 for(let i=a.length-1;i>0;i--){
  const value=rand();
  // A value of 1 picks index i+1 and silently creates a sparse, oversized
  // deck. NaN and other invalid values can likewise destroy a match.
  if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>=1)throw Error('نتيجة خلط الأوراق العشوائية غير صالحة');
  const j=Math.floor(value*(i+1));[a[i],a[j]]=[a[j],a[i]];
 }
 return a;
}
function deck(){return suits.flatMap(s=>Array.from({length:13},(_,i)=>({id:s+(i+2),s,r:i+2})));}
function sort(a){return a.sort((a,b)=>suits.indexOf(a.s)-suits.indexOf(b.s)||a.r-b.r);}
function deal(rand){const d=shuffle(deck(),rand);return Array.from({length:4},(_,i)=>sort(d.slice(i*13,i*13+13)));}
function winner(trick,trump){return trick.reduce((best,x)=>{if(x.card.s===best.card.s)return x.card.r>best.card.r?x:best;if(x.card.s===trump)return x;return best;}).p;}
function legal(hand,trick){if(!trick.length)return hand;const follow=hand.filter(c=>c.s===trick[0].card.s);return follow.length?follow:hand;}
function pick(hand,trick,trump,partner=true,avoid=false,p=0){let options=legal(hand,trick);const sorted=[...options].sort((a,b)=>(a.s===trump)-(b.s===trump)||a.r-b.r);if(!trick.length)return avoid?sorted[0]:sorted[sorted.length-1];const win=winner(trick,trump);if(avoid){const losing=options.filter(c=>winner([...trick,{p,card:c}],trump)!==p);return [...(losing.length?losing:options)].sort((a,b)=>b.r-a.r)[0];}if(partner&&win%2===p%2)return sorted[0];return sorted.find(c=>winner([...trick,{p,card:c}],trump)===p)||sorted[0];}
const api={suits,symbol,suitName,label,shuffle,deck,sort,deal,winner,legal,pick};
root.Cards=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
