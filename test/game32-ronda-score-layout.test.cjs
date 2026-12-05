'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

test('Game32 Ronda: per-player bonus and card counts render in dedicated accessible row',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="ronda"]');
 const felt=h.document.querySelector('.expanded-game .more-felt');
 const score=h.document.querySelector('.expanded-game .ronda-score-summary');
 assert.ok(felt,'missing Ronda board');
 assert.ok(score,'Ronda summary not placed in separate row');
 assert.equal(score.getAttribute('aria-label'),'حصيلة الروندا');
 assert.equal(score.querySelectorAll('span').length,2,'one independent badge for each player');
 assert.match(score.textContent,/ورقة/);
 assert.match(score.textContent,/مكافآت/);
 assert.ok(!felt.contains(score),'score cannot overlay table or be inside its padding');
 assert.deepEqual(h.errors,[]);
});
test('Game32 Ronda: empty starting score view remains correct after a human card',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="ronda"]');
 const prev=h.state().moves;
 const cards=h.document.querySelectorAll('.expanded-game [data-card]:not([disabled])');
 assert.ok(cards.length>=1);
 h.click('.expanded-game [data-card]:not([disabled])');
 assert.equal(h.state().moves,prev+1);
 const score=h.document.querySelector('.expanded-game .ronda-score-summary');
 assert.equal(score.querySelectorAll('span').length,2);
 assert.deepEqual(h.errors,[]);
});
