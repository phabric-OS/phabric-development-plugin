// Keeps src/engine/animated-globe.d.ts in step with the engine: every `@section` interface must list exactly the keys
// of that DEFAULT_CONFIG section (or of OVERLAY / KEYFRAME), and every literal union must match ENUMS.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBlock } from './load.mjs';
import { readText } from '../tools/sources.mjs';

const G = loadBlock('globe-engine', 'AnimatedGlobe');
const DTS = readText('src/engine/animated-globe.d.ts');

const aliases = {};
for (const m of DTS.matchAll(/^export type (\w+) = ([^;{]+);/gm)) aliases[m[1]] = m[2].trim();
const literals = type => {
  const t = aliases[type] || type;
  const parts = t.split('|').map(s => s.trim());
  if (!parts.every(p => /^('[^']*'|-?\d+)$/.test(p))) return null;      // not a pure literal union
  return parts.map(p => (p[0] === "'" ? p.slice(1, -1) : Number(p)));
};
// { section: { key: type } } from the @section interfaces. Nested object types stay as text.
const sections = {};
for (const m of DTS.matchAll(/\/\*\* @section ([\w.]+) \*\/\nexport interface \w+ \{\n([\s\S]*?)\n\}/g)) {
  const fields = {};
  for (const line of m[2].split('\n')) {
    const f = /^ {2}(\w+)\??: (.+);$/.exec(line);
    if (f) fields[f[1]] = f[2];
  }
  sections[m[1]] = fields;
}
const optional = new Set(['id']);                                    // added by sanitize, not in the defaults
const keysOf = s => Object.keys(sections[s]).filter(k => !optional.has(k)).sort();
const defaultsOf = s => (s === 'overlays' ? G.OVERLAY : s === 'timeline.keyframes' ? G.KEYFRAME : G.DEFAULT_CONFIG[s]);

test('every object section of the config has a typed interface', () => {
  const objects = Object.keys(G.DEFAULT_CONFIG).filter(k => G.DEFAULT_CONFIG[k] && typeof G.DEFAULT_CONFIG[k] === 'object');
  for (const s of objects) assert.ok(sections[s], 'no @section ' + s + ' in animated-globe.d.ts');
});
test('each interface lists exactly the keys the engine has', () => {
  for (const s in sections) assert.deepEqual(keysOf(s), Object.keys(defaultsOf(s)).sort(), s);
});
test('each literal union matches the engine ENUMS', () => {
  let checked = 0;
  for (const s in sections) {
    const prefix = s === 'timeline.keyframes' ? 'timeline.keyframes.' : s + '.';
    for (const k in sections[s]) {
      const allowed = G.ENUMS[prefix + k];
      if (!allowed) continue;
      const lit = literals(sections[s][k]);
      assert.ok(lit, prefix + k + ' is an enum in the engine but not a literal union in the types');
      assert.deepEqual([...lit].sort(), [...allowed].sort(), prefix + k);
      checked++;
    }
  }
  assert.ok(checked >= 30, 'only ' + checked + ' enums checked');
});
test('nested overlay enums match too', () => {
  const nested = { 'fill.kind': /kind: ([^;]+);/, 'outline.preset': /outline: \{ preset: ([^;]+);/, 'glow.preset': /glow: \{ preset: ([^;]+);/, 'fill.gradient': /gradient: (\w+) \}/ };
  for (const k in nested) {
    const m = nested[k].exec(DTS);
    assert.ok(m, k);
    assert.deepEqual([...literals(m[1].trim())].sort(), [...G.ENUMS['overlays.' + k]].sort(), 'overlays.' + k);
  }
});
