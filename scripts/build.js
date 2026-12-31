#!/usr/bin/env node
'use strict';
// Slate publishes from dist/. This copies the static site into dist/ —
// nothing is compiled, the files are already plain HTML/CSS/JS.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const skip = new Set(['dist', 'scripts', 'node_modules', 'package.json', 'package-lock.json', 'README.md', '.gitignore']);

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist);
let n = 0;
for (const f of fs.readdirSync(root)) {
  if (skip.has(f)) continue;
  fs.cpSync(path.join(root, f), path.join(dist, f), { recursive: true });
  n++;
}
console.log('built dist/ — ' + n + ' entries copied');
