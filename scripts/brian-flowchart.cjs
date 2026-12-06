'use strict';
// Generated source for editable live project flowchart. No outside dependencies.
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=name=>JSON.parse(fs.readFileSync(path.join(root,name),'utf8'));
const makeFlowchart=function makeFlowchart(state,tasks,games){
 const statuses={DONE_LOCAL:{color:"green",label:"مكتمل محلياً"},PARTIAL:{color:"red",label:"جزئي / يحتاج معالجة"},NOT_DONE:{color:"white",label:"لم يُستكمل"},DEFERRED:{color:"white",label:"مؤجل"}};
 const label=v=>String(v).replace(/"/g,"'").replace(/[\r\n]/g," ").replace(/[\[\]{}<>]/g,"");
 const grouped=[{id:"p0",name:"P00 — تأسيس المشروع والحوكمة",color:"green",tasks:[1,27]},
  {id:"p12",name:"P01–P02 — قواعد الألعاب ومحركاتها",color:"red",tasks:[2,3,4,5,6,7,8,9,10,11,12,13,14,15]},
  {id:"p3",name:"P03 — الاختبارات والاستعادة",color:"red",tasks:[16,17,18,19]},
  {id:"p4",name:"P04 — تجربة المستخدم والاعتماد البشري",color:"red",tasks:[20,21,22]},
  {id:"p5",name:"P05 — إصدار الويب المحلي",color:"red",tasks:[23,24,25,26,28]},
  {id:"p68",name:"P06–P08 — الخادم والشبكة والحسابات",color:"white",tasks:[29,30,31,33]},
  {id:"p9",name:"P09 — Windows والهواتف",color:"white",tasks:[32]},
  {id:"p10",name:"P10 — تشغيل الإنتاج والأمان والمراقبة",color:"white",tasks:[]},
  {id:"p11",name:"P11 — قبول وتسليم المشروع",color:"white",tasks:[]}];
 const taskColors={green:0,red:0,white:0};
 const lines=["flowchart TD",
  '  START(("بداية المشروع"))',
  '  OFFLINE["الألعاب الـ50 — قبول ويب محلي 50/50"]',
  '  FINAL["المطابقة النهائية لجواكر/الشبكة 0/50 — غير مكتملة"]',
  '  M1{"بوابة M1 — اعتماد الويب المحلي النهائي"}',
  '  END(("نهاية المشروع — لم تتحقق"))'];
 const stages=grouped.map(x=>x.id);
 lines.push("  START --> p0");
 for(let i=0;i<stages.length-1;i++){
  if(stages[i]==="p5"){lines.push("  p5 --> M1");lines.push("  M1 --> p68");continue;}
  lines.push("  "+stages[i]+" --> "+stages[i+1]);
 }
 lines.push("  p11 --> END","  p12 -.-> OFFLINE","  p12 -.-> FINAL");
 for(const group of grouped){lines.push('  '+group.id+'["'+label(group.name)+'"]');for(const id of group.tasks){const t=tasks.tasks.find(x=>x.number===id);if(!t)throw Error("Missing task "+id);const cls=statuses[t.status];if(!cls)throw Error("Unexpected status "+t.status);taskColors[cls.color]++;const sid="T"+String(id).padStart(2,"0");const extra=id===19?` — ${state.testedEvidence.persistence?.passing||"?"}/${state.testedEvidence.persistence?.total||"?"} اختبار`:id===8?" — Issue #49":"";lines.push('  '+sid+'["'+String(id).padStart(2,"0")+" · "+label(t.name)+extra+" — "+cls.label+'"]');lines.push("  "+group.id+" -.-> "+sid);lines.push("  class "+sid+" "+cls.color);}lines.push("  class "+group.id+" "+group.color);}
 lines.push("  class START,OFFLINE green","  class FINAL,p12,p3,p4,p5 red","  class M1,p68,p9,p10,p11,END white","  classDef green fill:#e2f8e8,stroke:#15803d,color:#14532d,stroke-width:2px","  classDef red fill:#ffe7e7,stroke:#c62828,color:#7f1d1d,stroke-width:2px","  classDef white fill:#ffffff,stroke:#64748b,color:#334155,stroke-width:2px");
 // Node statuses derive from the trackers; separate 50-game table preserves game-level context.
 const tbl=games.games.map(g=>`| ${String(g.number).padStart(2,"0")} | ${g.name} | ${g.offlineAccepted?"🟢 محلي مكتمل":"⚪ غير مكتمل"} | ${g.fullAccepted?"🟢 نهائي":"🔴 اعتماد شامل ناقص"} | ${g.blockers?.length?g.blockers.map(z=>`[تفاصيل](${z})`).join("، "):"—"} |`);
 const summary=tasks.counts;
 const body=[
 "# فلو شارت براين — فتّة لعبت (مرجع قابل للتحديث)",
 "",
 "> هذا الرسم يُنتج من سجلات **الـ33 مهمة** و**الـ50 لعبة**؛ لا تُعدّل مربعاته يدويًا. حدّث متتبعات براين ثم شغّل `node scripts/brian-flowchart.cjs --write`.",
 "> **اللون الأخضر يعني مكتملًا محليًا فقط، وليس اعتماد الإنتاج أو التطابق النهائي مع جواكر.**",
 "",
 "🟩 **أخضر:** منجز ضمن نطاقه المثبت · 🟥 **أحمر:** عمل جزئي/خلل/اعتماد غير مستوفى · ⬜ **أبيض:** لم ينجز أو مؤجل.",
 "",
 `**لقطة الحالة:** ${summary.DONE_LOCAL} مكتمل محليًا + ${summary.PARTIAL} جزئي + ${summary.NOT_DONE} غير مكتمل + ${summary.DEFERRED} مؤجل = ${summary.total} مهمة. الألعاب: ${games.counts.offlineAccepted}/${games.counts.games} محليًا و${games.counts.fullAccepted}/${games.counts.games} نهائيًا. توقيعات UX: ${games.counts.humanUXSignoff}/${games.counts.games}.`,
 "",
 "## 1. المسار الكامل من البداية إلى التسليم (جميع المهام الـ33)",
 "",
 "```mermaid",...lines,"```",
 "",
 "## 2. ما الذي يمنع انتقال مراحل المشروع؟",
 "",
 "| البوابة | الحكم | ما ينقص |",
 "|---|---|---|",
 "| M1 — اعتماد الويب المحلي | 🔴 غير مستوفاة | التحقق من فروقات القواعد، مراجعة UX البشرية، الاختبار على أجهزة حقيقية واعتماد المالك |",
 "| M2 — تشغيل الشبكة | ⚪ مؤجل | بعد M1: خادم authoritative، اللعب الجماعي الحقيقي، الاستعادة والحماية |",
 "| M3 — Windows والهواتف | ⚪ مؤجل | بعد M1 وبموافقة المالك؛ اختبار حزم الأنظمة والأجهزة |",
 "| M4 — النشر الإنتاجي | ⚪ لم يبدأ | أمن، مراقبة، نسخ احتياطية، استرجاع، أحمال وتراجع |",
 "| M5 — التسليم النهائي | ⚪ لم يبدأ | 50 لعبة معتمدة نهائيًا، 33 مهمة حسب النطاق، موافقة المالك |",
 "",
 "## 3. فهرس الألعاب الـ50 — تمييز القبول المحلي عن النهائي",
 "",
 "| # | اللعبة | نطاق الويب المحلي | الاعتماد النهائي | مانع مثبت |",
 "|---:|---|---|---|---|",
 ...tbl,
 "",
 "## 4. مصادر الحقيقة والتحديث",
 "",
 "- [لوحة براين](./BRIAN_DASHBOARD.md) · [الخطة الكاملة](./BRIAN_MASTER_PLAN.md) · [آخر حالة](./BRIAN_CURRENT_STATE.json)",
 "- [متتبع المهام الـ33](./BRIAN_33_TASKS_TRACKER.json) · [متتبع الألعاب الـ50](./BRIAN_50_GAMES_TRACKER.json) · [سجل الاعتماد الآلي](./jawaker-50-acceptance-machine-register.json)",
 "- [Issue #49 — طاولة 31](https://github.com/ibraheemodeh/fattet-l3bet/issues/49) · [Pull Request #23 (Draft)](https://github.com/ibraheemodeh/fattet-l3bet/pull/23)",
 "- للتحديث: غيّر مصدر الحقيقة، حدث تفاصيل الاختبار والرابط، ثم `node scripts/brian-flowchart.cjs --write` وبعدها `node scripts/brian-flowchart.cjs --check` و`node --test test/brian-tracker-integrity.test.cjs`.",
 "- **التحديث ليس آنيًا تلقائيًا أثناء غياب الجلسة**؛ الرسم يتجدد عند تشغيل المولد والتزامن في GitHub. بوابة CI تكشف مخططًا قديمًا إذا تغيرت السجلات.",
 "",
 "## 5. دليل الاختبارات الحالي",
 "",
 `- حفظ/استئناف HTML: [${state.testedEvidence.persistence?.passing||"?"}/${state.testedEvidence.persistence?.total||"?"} ناجح](${state.testedEvidence.persistence?.run||"#"}).`,
 `- المصدر التنفيذي المرشح: \`${state.latestCandidate?.sha?.slice(0,12)||"غير محدد"}\`. بوابات الويب والعامة افحصها [GitHub Actions](https://github.com/ibraheemodeh/fattet-l3bet/actions) قبل ترقية الاعتماد.`,
 "- لا يبرهن هذا المخطط وحده مطابقة قواعد جواكر أو نجاح تجربة المستخدم النهائية.",
 ""
 ];
 return {markdown:body.join("\n"),taskColors,taskCount:summary.total,gameCount:games.games.length};
};
function main(){
 const state=read('docs/BRIAN_CURRENT_STATE.json');
 const tasks=read('docs/BRIAN_33_TASKS_TRACKER.json');
 const games=read('docs/BRIAN_50_GAMES_TRACKER.json');
 const expected=makeFlowchart(state,tasks,games).markdown;
 const dest=path.join(root,'docs/BRIAN_FLOWCHART.md');
 if(process.argv.includes('--write')){fs.writeFileSync(dest,expected);console.log('Updated '+dest);return;}
 const current=fs.existsSync(dest)?fs.readFileSync(dest,'utf8'):'';
 if(current!==expected){console.error('BRIAN_FLOWCHART.md is stale. Run: node scripts/brian-flowchart.cjs --write');process.exitCode=1;return;}
 console.log('Brian flowchart is current');
}
if(require.main===module)main();
module.exports={makeFlowchart};
