// Builds the single-file designer, dist/animated-globe.html, from index.html, styles.css and src/. It opens from disk
// (file://) with nothing else beside it. Usage: node tools/build.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { ROOT, inline, readText } from './sources.mjs';

const out = inline(readText('index.html'));
mkdirSync(new URL('dist/', ROOT), { recursive: true });
writeFileSync(new URL('dist/animated-globe.html', ROOT), out);
console.log('dist/animated-globe.html: ' + (out.length / 1024).toFixed(1) + ' KB');
