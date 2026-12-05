'use strict';
/*
 * Verify the pinned standalone HTML is byte-for-byte output from the
 * repository's scripts/bundle.cjs logic on checked-out sources.
 *
 * Run after checkout:
 *   node scripts/qa/check_trix_latest_html.cjs
 *
 * Read-only. Intentionally FAILS when source changes and HTML is stale.
 * This is not proof of native-browser storage or full Jawaker parity.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '../..');
const sourceCommit = 'e5fb01642fd53acca04f60c53892550d2b53c161';
const artifact = 'gh-pages/Fattet_L3bet_Offline_Latest_Game04_20261129.html';
const prefix = '<!-- Exact offline bundle snapshot source commit ' + sourceCommit + ' -->\n';
const load = name => fs.readFileSync(path.join(root, name), 'utf8');

function generate() {
  let html = load('src/index.html');
  html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
  html = html.replace('<link rel="stylesheet" href="styles.css">',
    () => '<style>' + load('src/styles.css') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, file) =>
    '<script>' + load('src/' + file).replace(/<\/script/gi, '<\\/script') + '</script>');
  const chess = load('src/vendor/chess.mjs').replace(
    /export\s*\{[^}]*\};?\s*(?:\/\/[^\n]*)?\s*$/, '');
  const app = load('src/app.js').replace(/^import[^\n]+\n/, '');
  html = html.replace('<script type="module" src="app.js"></script>',
    () => '<script type="module">' + chess + '\n' + app + '</script>');
  return prefix + html;
}

const actual = load(artifact);
const expected = generate();
const sha256 = data => crypto.createHash('sha256').update(data, 'utf8').digest('hex');
const scriptCount = (actual.match(/<script/g) || []).length;
if (expected !== actual) {
  const firstDiff = [...expected].findIndex((c, i) => actual[i] !== c);
  throw new Error('STALE BUNDLE: source differs from ' + artifact + '. First mismatch at ' + firstDiff);
}
if (scriptCount !== 23) throw new Error('Expected 23 scripts, got ' + scriptCount);
if (/<script[^>]+\bsrc\s*=/.test(actual) || /href="styles\.css"/.test(actual)) {
  throw new Error('Unexpected external script/style references');
}
console.log(JSON.stringify({
  status: 'PASS_SOURCE_BUNDLE_EXACT_MATCH',
  sourceCommit, artifact, utf8Bytes: Buffer.byteLength(actual, 'utf8'),
  scripts: scriptCount, sha256: sha256(actual)
}, null, 2));
