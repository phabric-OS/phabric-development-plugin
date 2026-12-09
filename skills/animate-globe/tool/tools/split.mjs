// One-off: cuts the single-file index.html into styles.css and src/**.js, and rewrites index.html to refer to them.
// Refuses to write anything unless inlining the parts again gives back the original byte for byte.
// Usage: node tools/split.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, SCRIPTS, STYLES, STYLE_LINK, scriptTag, inline, readText } from './sources.mjs';

const original = readText('index.html');
const parts = {};
let html = original;

const style = /^<style>\n([\s\S]*?)^<\/style>$/m.exec(html);
if (!style) throw new Error('No <style> block at the start of a line');
parts[STYLES] = style[1];
html = html.replace(style[0], () => STYLE_LINK);

for (const id in SCRIPTS) {
  const m = new RegExp('^<script id="' + id + '">\\n([\\s\\S]*?)^</script>$', 'm').exec(html);
  if (!m) throw new Error('No <script id="' + id + '"> block');
  parts[SCRIPTS[id]] = m[1];
  html = html.replace(m[0], () => scriptTag(id));
}

const again = inline(html, p => parts[p]);
if (again !== original) throw new Error('Round trip differs from the original; nothing written');

for (const p in parts) {
  const file = fileURLToPath(new URL(p, ROOT));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, parts[p]);
}
writeFileSync(new URL('index.html', ROOT), html);
console.log('split into ' + Object.keys(parts).length + ' files; index.html is now ' + html.length + ' chars (was ' + original.length + ')');
