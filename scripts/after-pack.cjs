const fs = require('node:fs/promises');
const path = require('node:path');
module.exports = async ({appOutDir, electronPlatformName}) => {
  if (electronPlatformName !== 'win32') return;
  const executable = path.join(appOutDir, 'Fattet L3bet.exe');
  await fs.access(executable);
  // Some packaging environments retain Electron's original binary after rename.
  // Only remove this redundant generated binary, never user data.
  await fs.rm(path.join(appOutDir, 'electron.exe'), {force:true});
  await fs.writeFile(path.join(appOutDir, 'START-HERE.txt'), '\uFEFFفته لعبت — نسخة Windows 0.2.0\r\n\r\n1. فك كل محتويات ZIP أولًا (Extract All).\r\n2. افتح Fattet L3bet.exe.\r\n3. اترك بقية الملفات في نفس المجلد.\r\n\r\nهذه دفعة تجريبية من 17 لعبة محلية ضمن مشروع 50 لعبة. باقي الألعاب معلّمة بوضوح بأنها غير منفذة.\r\nالمباراة والنتائج تُحفظ تلقائيًا على جهازك.\r\nلا تحتاج إلى إنترنت أو Node.js.\r\n\r\nBuild: 0.2.0 | Windows x64\r\nOpen Fattet L3bet.exe after extracting ALL files. Do not move the EXE alone.\r\n');
};
