import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { G, GlobeLib as L, GlobeKit, kit as K, engineSource } from '../tools/node-kit.mjs';

const plain = G.sanitize({});
const strip = s => L.stripComments(s.replace(/^\s+|\s+$/g, '') + '\n');

test('the engine file carries exactly the modules a design uses', () => {
  const ov = G.sanitize({ overlays: [{ text: 'Hi' }] });
  const tl = G.sanitize({ timeline: { enabled: true, keyframes: [{ type: 'zoom', at: 0, dur: 1 }] } });
  assert.equal(engineSource(plain).includes("name: 'overlays'"), false);
  assert.ok(engineSource(ov).includes("name: 'overlays'"));
  assert.ok(engineSource(tl).length > engineSource(plain).length);
  assert.equal(engineSource(G.sanitize({ timeline: { enabled: true } })), engineSource(plain));   // no keyframes: no module
  assert.deepEqual([...GlobeKit.MODULE_BLOCKS.map(m => m.id)], ['globe-overlays', 'globe-timeline', 'globe-draw', 'globe-flare']);
  assert.ok(strip(engineSource(plain)).length > 0);
});
test('the draw module is exported only for a design that draws', () => {
  const kf = [{ type: 'draw', dur: 2, from: { amount: 0, style: 'sweep' }, to: { amount: 'design', style: 'sweep' } }];
  const yes = G.sanitize({ timeline: { enabled: true, keyframes: kf } }), off = G.sanitize({ timeline: { enabled: false, keyframes: kf } });
  const other = G.sanitize({ timeline: { enabled: true, keyframes: [{ type: 'opacity', from: { opacity: 0 }, to: { opacity: 'design' } }] } });
  const has = c => engineSource(c).includes("name: 'draw'");
  assert.deepEqual([has(yes), has(off), has(other), has(G.sanitize({}))], [true, false, false, false]);
  assert.ok(engineSource(yes).indexOf("name: 'timeline'") < engineSource(yes).indexOf("name: 'draw'"), 'the timeline comes first');
  assert.ok(engineSource(yes).includes('uDrawM') && !/\/\/ segments past the drawn part/.test(engineSource(yes)), 'the shader patch is carried, its code comments are not');
});
test('the flare module is exported only for a design with the flare on', () => {
  const on = G.sanitize({ flare: { enabled: true } }), has = c => engineSource(c).includes("name: 'flare'");
  assert.deepEqual([has(on), has(G.sanitize({})), has(G.sanitize({ flare: { motion: 'solar' } }))], [true, false, false]);
  const both = G.sanitize({ flare: { enabled: true }, timeline: { enabled: true, keyframes: [{ type: 'draw', dur: 2, from: { amount: 0, style: 'line' }, to: { amount: 'design', style: 'line' } }] } });
  assert.ok(engineSource(both).indexOf("name: 'draw'") < engineSource(both).indexOf("name: 'flare'"), 'after the draw module');
  assert.ok(K.promptText(on, '50m').includes('Atmospheric Flare') && !K.promptText(G.sanitize({}), '50m').includes('Atmospheric Flare'));
  const core = engineSource(G.sanitize({})), mod = engineSource(on).slice(core.length);
  assert.ok(engineSource(on).startsWith(core) && !core.includes('uMot'), 'the module follows the engine, which has none of it');
  assert.ok(mod.includes('uMot') && mod.includes('uEv[6]') && !mod.includes('// '), 'the shader is carried, its code comments are not');
  assert.equal(engineSource(G.sanitize({ flare: { enabled: false, motion: 'solar', strength: 1 } })), engineSource(G.sanitize({})), 'a flare that is off costs an export nothing');
});
test('install-react writes the component folder and keeps a changed component', () => {
  const dir = mkdtempSync(join(tmpdir(), 'globe-react-'));
  try {
    const cfg = join(dir, 'in.json'), out = join(dir, 'animated-globe');
    writeFileSync(cfg, JSON.stringify({ land: { style: 'hex' }, overlays: [{ text: 'Hi' }] }));
    const script = fileURLToPath(new URL('../tools/install-react.mjs', import.meta.url));
    const run = () => JSON.parse(execFileSync(process.execPath, [script, '--config', cfg, '--out', out], { encoding: 'utf8' }));
    const first = run();
    assert.deepEqual(readdirSync(out).sort(), ['AnimatedGlobe.tsx', 'animated-globe.d.ts', 'animated-globe.js', 'globe.config.json', 'index.ts']);
    assert.equal(first.modules.overlays, true); assert.equal(first.modules.draw, false);
    assert.equal(first.modules.flare, false);
    writeFileSync(cfg, JSON.stringify({ land: { style: 'hex' }, overlays: [{ text: 'Hi' }], flare: { enabled: true, motion: 'solar' } }));
    const lit = run();
    assert.equal(lit.modules.flare, true);
    assert.ok(readFileSync(join(out, 'animated-globe.js'), 'utf8').includes("name: 'flare'"), 'the installed engine carries the flare module');
    assert.equal(JSON.parse(readFileSync(join(out, 'globe.config.json'), 'utf8')).flare.motion, 'solar');
    assert.equal(JSON.parse(readFileSync(join(out, 'globe.config.json'), 'utf8')).land.style, 'hex');
    assert.ok(readFileSync(join(out, 'animated-globe.js'), 'utf8').startsWith('/* eslint-disable */\n// @ts-nocheck\n/*! Animated Globe'));
    writeFileSync(join(out, 'AnimatedGlobe.tsx'), '// mine');
    const second = run();
    assert.deepEqual([...second.kept].sort(), ['AnimatedGlobe.tsx', 'index.ts']);
    assert.equal(readFileSync(join(out, 'AnimatedGlobe.tsx'), 'utf8'), '// mine');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the kit loads with no DOM and builds every file', () => {
  const files = K.kitFiles(plain, { tier: '50m', land: null });
  assert.deepEqual([...files.map(f => f.name)], ['INTEGRATION_PROMPT.md', 'animated-globe.js', 'globe.config.json', 'globe.html', 'embed-snippet.html']);
  for (const f of files) assert.equal(typeof f.text, 'string', f.name);
  assert.deepEqual(JSON.parse(files[2].text), JSON.parse(JSON.stringify(plain)));
  assert.equal(files[1].text, engineSource(plain));
});
test('coastline data joins the kit only when given', () => {
  const files = K.kitFiles(plain, { tier: '110m', land: '{"type":"Topology"}' });
  assert.equal(files[files.length - 1].name, 'land-110m.json');
});
test('the prompt carries the design and the snippet points at the engine file', () => {
  const p = K.promptText(plain, '50m');
  assert.ok(p.startsWith('# Add the Animated Globe to this project'));
  assert.ok(p.includes(JSON.stringify(plain, null, 2)));
  assert.ok(p.includes('land-50m.json'));
  assert.equal(p.includes('## Overlays'), false);
  assert.ok(K.promptText(G.sanitize({ overlays: [{ text: 'Hi' }] }), '50m').includes('## Overlays'));
  assert.ok(K.snippetText(plain).includes('<script src="animated-globe.js"></script>'));
});
test('the standalone page holds no stray closing tag from the config', () => {
  const page = K.pageText(G.sanitize({ meta: { name: '</script><b>' } }), null);
  assert.equal(page.split('</script>').length - 1, 2);
  assert.ok(page.includes('\\u003c/script>'));
});
test('ratio names and size words', () => {
  assert.equal(K.ratioName(1.7778), '16:9');
  assert.equal(K.ratioName(1.5), '1.5:1');
  assert.equal(K.sizeWords(G.sanitize({ container: { width: 'fixed', widthPx: 800, height: 'aspect', aspect: 1 } })), '800 px wide, at a 1:1 aspect ratio');
});
test('the zip has a local header per file, a central directory and an end record', async () => {
  const enc = new TextEncoder();
  const blob = K.zip([{ name: 'a.txt', data: enc.encode('hello') }, { name: 'b/c.txt', data: enc.encode('world!') }]);
  const buf = new DataView(await blob.arrayBuffer());
  assert.equal(buf.getUint32(0, true), 0x04034b50);
  const end = buf.byteLength - 22;
  assert.equal(buf.getUint32(end, true), 0x06054b50);
  assert.equal(buf.getUint16(end + 10, true), 2);
  assert.equal(buf.getUint32(18, true), 5);                                   // stored size of a.txt
  assert.equal(buf.getUint32(14, true), 0x3610a686);                          // CRC-32 of "hello"
});
