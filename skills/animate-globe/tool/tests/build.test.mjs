import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ROOT, SCRIPTS, inline, readText } from '../tools/sources.mjs';

test('index.html refers to every source file, and inlining leaves no reference behind', () => {
  const page = inline(readText('index.html'));
  for (const id in SCRIPTS) assert.ok(page.includes('<script id="' + id + '">\n'), id + ' is inlined');
  assert.equal(/<script id="globe-[a-z]+" src=/.test(page), false);
  assert.equal(page.includes('href="styles.css"'), false);
});
test('the committed dist/animated-globe.html is up to date (run npm run build)', () => {
  const dist = new URL('dist/animated-globe.html', ROOT);
  assert.ok(existsSync(dist), 'dist/animated-globe.html is missing');
  assert.equal(readText('dist/animated-globe.html').replace(/\r\n/g, '\n'), inline(readText('index.html')).replace(/\r\n/g, '\n'));
});
