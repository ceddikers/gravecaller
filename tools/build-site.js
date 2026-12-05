// Builds the live site's page: every script index.html loads, in the same order, joined into one file, so a
// player's browser fetches one script instead of 160. The repo's own index.html is left alone (it's what every
// test page and local server uses); only the copy that goes to GitHub Pages is changed.
//
//   node tools/build-site.js <out dir> [page name]
//
// Writes <out dir>/<page name, default index.html> and <out dir>/game.<hash>.js. The hash changes whenever any
// script does, so browsers never keep an old build. Run by .github/workflows/pages.yml on every push to main.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const root = path.resolve(__dirname, '..');
const out = path.resolve(process.argv[2] || '_site'), page = process.argv[3] || 'index.html';
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const tag = /<script src="([^"?]+)(?:\?[^"]*)?"><\/script>\r?\n?/g;
const files = [...html.matchAll(tag)].map(m => m[1]);
if (files.length < 50) throw new Error(`only ${files.length} scripts found in index.html: has its layout changed?`);

// Each file stays as it was, on its own lines, with its name above it so an error's place can be found.
// (They already share one global scope as separate scripts, so joining them changes nothing about how they run.)
const parts = files.map(f => {
  const src = fs.readFileSync(path.join(root, f), 'utf8').replace(/^﻿/, '');
  return `// ==== ${f}\n${src}\n;`;
});
const code = parts.join('\n');
const hash = crypto.createHash('sha1').update(code).digest('hex').slice(0, 10), name = `game.${hash}.js`;

// the page: the first script tag becomes the one file, the rest go
let first = true;
const built = html.replace(tag, () => (first ? ((first = false), `<script src="${name}"></script>\n`) : ''));

fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (/^game\.[0-9a-f]{10}\.js$/.test(f)) fs.unlinkSync(path.join(out, f));   // (an older build's file)
fs.writeFileSync(path.join(out, name), code);
fs.writeFileSync(path.join(out, page), built);
console.log(`${files.length} scripts -> ${name} (${(code.length / 1024).toFixed(0)} KB), ${page}`);
