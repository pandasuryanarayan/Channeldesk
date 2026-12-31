#!/usr/bin/env node
'use strict';
// Run before every deploy: stamps one build id into version.json, every HTML
// page (asset query strings + meta tag) and the BUILD constant in app.js.
//   node scripts/bump-build.js            -> timestamp build id
//   node scripts/bump-build.js 20261229-1900
const fs = require('fs');
const path = require('path');

const pub = path.join(__dirname, '..');   // the frontend files sit at the repo root
const vfile = path.join(pub, 'version.json');
const version = JSON.parse(fs.readFileSync(vfile, 'utf8'));

const build = process.argv[2] || new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 12);
version.build = build;
fs.writeFileSync(vfile, JSON.stringify(version, null, 2) + '\n');

const htmlFiles = fs.readdirSync(pub).filter((f) => f.endsWith('.html'));
for (const f of htmlFiles) {
  const p = path.join(pub, f);
  let s = fs.readFileSync(p, 'utf8');
  s = s.replace(/\?v=[A-Za-z0-9._-]+/g, '?v=' + build);
  s = s.replace(/<meta name="cd-build" content="[^"]*">/, '<meta name="cd-build" content="' + build + '">');
  if (!s.includes('name="cd-build"')) s = s.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="cd-build" content="' + build + '">');
  fs.writeFileSync(p, s);
}

const appJs = path.join(pub, 'app.js');
let a = fs.readFileSync(appJs, 'utf8');
a = a.replace(/const BUILD = '[^']*';/, "const BUILD = '" + build + "';");
fs.writeFileSync(appJs, a);

console.log('Build stamp set to ' + build + ' (' + htmlFiles.length + ' pages, version.json, app.js)');
