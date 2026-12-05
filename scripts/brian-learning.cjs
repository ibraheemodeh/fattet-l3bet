'use strict';
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const ledgerFile=path.join(ROOT,'docs/BRIAN_LEARNING_LEDGER.json');
const reportFile=path.join(ROOT,'docs/BRIAN_LEARNING_REPORT.md');
const sha=/^[0-9a-f]{40}$/;
const run=/^https:\/\/github\.com\/ibraheemodeh\/fattet-l3bet\/actions\/runs\/[0-9]+$/;
const safeTest=/^test\/[a-zA-Z0-9_-]+\.test\.cjs$/;
function validate(data,exists=fs.existsSync){
 const errors=[],ids=new Set(),signatures=new Set(),tests=new Set(),stages=new Set();
 if(!data||data.schemaVersion!==1||!Array.isArray(data.lessons))return {ok:false,errors:['invalid schema']};
 if(data.nextGame!==data.currentCompletedGame+1)errors.push('next game order invalid');
 for(const l of data.lessons){
  if(!/^BL-[0-9]{3}$/.test(l.id||'')||ids.has(l.id))errors.push('duplicate or invalid ID');
  ids.add(l.id);
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(l.signature||'')||signatures.has(l.signature))errors.push('duplicate or invalid signature');
  signatures.add(l.signature);
  if(!['P0','P1','P2','P3'].includes(l.severity))errors.push('invalid severity');
  if(!['rules','ci','save','engine','release','ui','governance'].includes(l.stage))errors.push('invalid stage');
  stages.add(l.stage);
  for(const p of ['failure','rootCause','prevention','reuseCheck']){
   if(typeof l[p]!=='string'||l[p].trim().length<18)errors.push(l.id+' missing '+p);
  }
  if(!sha.test(l.fixSha||''))errors.push(l.id+' fix SHA missing');
  if(!l.verified||!sha.test(l.verified.sourceSha||'')||!run.test(l.verified.ciRun||'')||l.verified.result!=='SUCCESS')errors.push(l.id+' evidence missing');
  if(!safeTest.test(l.testPath||'')||!exists(path.join(ROOT,l.testPath)))errors.push(l.id+' missing test');
  tests.add(l.testPath);
 }
 if(data.lessons.length<1)errors.push('no lessons');
 return {ok:errors.length===0,errors,metrics:{lessons:ids.size,tests:tests.size,stages:stages.size}};
}
function report(data,exists=fs.existsSync){
 const v=validate(data,exists);
 if(!v.ok)throw Error(v.errors.join('; '));
 return [
  '# براين — مختبر التعلم والتحسين المستمر',
  '',
  'هذا تعلم تشغيلي واختباري موثق داخل المشروع وليس تدريبًا جديدًا لأوزان نموذج الذكاء الاصطناعي.',
  '',
  'آخر مراجعة: '+data.date+' | آخر لعبة مغلقة محليًا: '+data.currentCompletedGame+' | اللعبة التالية: '+data.nextGame,
  '',
  'الدروس المثبتة: '+v.metrics.lessons+' | اختبارات مرتبطة: '+v.metrics.tests+' | مجالات: '+v.metrics.stages,
  '',
  '## الدروس المرتبطة بأدلة',
  '',
  ...data.lessons.map(l=>'- '+l.id+' ['+l.severity+'/'+l.stage+'] '+l.failure+' السبب: '+l.rootCause+' الوقاية: '+l.prevention+' الاختبار: '+l.testPath),
  '',
  '## أسئلة إلزامية قبل إغلاق اللعبة '+String(data.nextGame).padStart(2,'0'),
  '',
  ...data.lessons.slice().sort((a,b)=>a.severity.localeCompare(b.severity)).map(l=>'- [ ] '+l.id+' '+l.reuseCheck),
  '',
  '## دورة التطوير الذاتي',
  '',
  '1. سجّل العيب وأعد إنتاجه قبل تعديل الكود.',
  '2. حدّد السبب الجذري، لا العرض المرئي فقط.',
  '3. أضف اختبارًا رجعيًا يحمي من تكرار نفس العيب.',
  '4. شغّل اختبارات المحرك والمتصفح والحفظ والنشر على SHA واحد.',
  '5. بعد النجاح سجّل الدرس ومصدره واختباره، وطبّق الوقاية في اللعبة التالية.',
  '6. إذا تكرر العيب، لا تغيّر وصفه فقط؛ حسّن قاعدة الاختبار أو التصميم.',
  '',
  'لا تعتبر هذا التقرير إثباتًا لعدم تكرار الأخطاء. نجاح GitHub CI يحتاج تحققًا حيًا مستقلًا، ولا دمج في main أو اعتماد إنتاج دون موافقة المالك.',
  ''
 ].join('\n');
}
function main(args=process.argv.slice(2)){
 const data=JSON.parse(fs.readFileSync(ledgerFile,'utf8'));
 const generated=report(data);
 if(args.includes('--write')){fs.writeFileSync(reportFile,generated);console.log('Learning report updated');return;}
 if(args.includes('--next')){console.log(data.lessons.map(l=>l.id+': '+l.reuseCheck).join('\n'));return;}
 if(args.includes('--check')||!args.length){
  if(!fs.existsSync(reportFile)||fs.readFileSync(reportFile,'utf8')!==generated)throw Error('Learning report stale; use --write');
  const m=validate(data).metrics;
  console.log('Learning gate PASS: '+m.lessons+' lessons, '+m.tests+' tests');
  return;
 }
 throw Error('Expected --check, --write or --next');
}
if(require.main===module)main();
module.exports={validate,report};
