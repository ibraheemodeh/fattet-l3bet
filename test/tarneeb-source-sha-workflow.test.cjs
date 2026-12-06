'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');

const workflow=readFileSync(join(__dirname,'../.github/workflows/tarneeb-browser-acceptance.yml'),'utf8');

test('Tarneeb PR acceptance checks out the actual head SHA, not the temporary merge SHA',()=>{
  assert.match(workflow,/\bpull_request:\s*\n\s*branches:/);
  assert.match(workflow,/uses: actions\/checkout@v4\s*\n\s*with:\s*\n\s*ref: \$\{\{ github\.event\.pull_request\.head\.sha \|\| github\.sha \}\}/);
  assert.match(workflow,/checked="\$\(git rev-parse HEAD\)"/);
  assert.match(workflow,/expected="\$\{\{ github\.event\.pull_request\.head\.sha \|\| github\.sha \}\}"/);
  assert.match(workflow,/test "\$checked" = "\$expected"/);
});

test('Tarneeb offline review HTML and SOURCE_SHA.txt describe the identical tested SHA',()=>{
  assert.match(workflow,/echo "sha=\$checked" >> "\$GITHUB_OUTPUT"/);
  assert.match(workflow,/printf '%s\\n' "\$\{\{ steps\.source\.outputs\.sha \}\}" > dist\/SOURCE_SHA\.txt/);
  assert.match(workflow,/name: tarneeb-owner-review-\$\{\{ steps\.source\.outputs\.sha \}\}/);
  assert.doesNotMatch(workflow,/tarneeb-owner-review-\$\{\{ github\.sha \}\}/);
  assert.doesNotMatch(workflow,/printf '%s\\n' "\$GITHUB_SHA" > dist\/SOURCE_SHA\.txt/);
});
