import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { loadBlock, blockText } from './load.mjs';
const G = loadBlock('globe-engine', 'AnimatedGlobe');

test('engine loads without a DOM', () => {
  assert.equal(typeof G.create, 'function');
  assert.equal(typeof G.sanitize, 'function');
});

test('defaults are v2', () => {
  const c = G.sanitize({});
  assert.equal(c.version, 2);
  assert.equal(c.ocean.mode, 'solid');
  assert.deepEqual({ ...c.container }, { width: 'responsive', widthPx: 960, height: 'responsive', aspect: 1.7778, heightPx: 600, position: 'relative', x: 480, y: 300, radius: 0 });
  assert.equal('oceanTransparent' in c.globe, false);
});
test('v1 oceanTransparent migrates silently', () => {
  const notes = [];
  const c = G.sanitize({ version: 1, globe: { oceanTransparent: true } }, notes);
  assert.equal(c.ocean.mode, 'clear');
  assert.deepEqual([...notes], []);
  assert.equal(G.sanitize({ globe: { oceanTransparent: false } }).ocean.mode, 'solid');
});
test('an explicit ocean.mode wins over the v1 key', () => {
  assert.equal(G.sanitize({ globe: { oceanTransparent: true }, ocean: { mode: 'solid' } }).ocean.mode, 'solid');
});
test('a v1 key in an update patch still takes effect', () => {
  const p = G.util.migrate({ globe: { oceanTransparent: true, scale: 1.2 } });
  assert.equal(p.ocean.mode, 'clear');
  assert.equal('oceanTransparent' in p.globe, false);
  assert.equal(p.globe.scale, 1.2);
  assert.equal(G.util.migrate({ globe: { oceanTransparent: true }, ocean: { mode: 'solid' } }).ocean.mode, 'solid');
  const plain = { land: { style: 'hex' } };
  assert.equal(G.util.migrate(plain), plain);
});
test('container values are clamped and enumerated', () => {
  const notes = [];
  const c = G.sanitize({ container: { width: 'fixed', widthPx: 99999, height: 'tall', radius: 7.6 } }, notes);
  assert.equal(c.container.width, 'fixed');
  assert.equal(c.container.widthPx, 4096);
  assert.equal(c.container.height, 'responsive');
  assert.equal(c.container.radius, 8);
  assert.equal(notes.length, 2);
});
test('meta survives', () => {
  assert.deepEqual({ ...G.sanitize({ meta: { name: 'Night Lights', savedAt: '2026-12-08T10:00:00Z' } }).meta }, { name: 'Night Lights', savedAt: '2026-12-08T10:00:00Z' });
});
test('use() registers modules by name', () => {
  const H = loadBlock('globe-engine', 'AnimatedGlobe');
  H.use({ name: 'a', init: () => ({}) }).use({ name: 'b', init: () => ({}) }).use({ name: 'a', init: () => ({}) });
  assert.deepEqual([...H.modules()], ['a', 'b']);
});
test('phase 2 defaults', () => {
  const c = G.sanitize({});
  assert.deepEqual({ ...c.ocean }, { mode: 'solid', opacity: 0.35, blur: 0.5, edge: 0.3 });
  assert.deepEqual([c.land.fillMode, c.land.glassOpacity, c.land.glassBlur], ['solid', 0.5, 0.4]);
  assert.deepEqual([c.light.colorMode, c.light.gradient, c.light.shadowMode, c.light.shadowGradient], ['solid', 'golden', 'flat', 'dusk']);
});
test('a phase 1 config gains the phase 2 defaults with no notes', () => {
  const notes = [];
  const c = G.sanitize({ version: 2, ocean: { mode: 'clear' }, light: { enabled: true } }, notes);
  assert.equal(c.ocean.mode, 'clear');
  assert.equal(c.ocean.opacity, 0.35);
  assert.equal(c.light.colorMode, 'solid');
  assert.deepEqual([...notes], []);
});
test('glass and gradient values are clamped and enumerated', () => {
  const notes = [];
  const c = G.sanitize({ ocean: { mode: 'glass', opacity: 3, blur: -1 }, light: { gradient: 'plasma', shadowGradient: 'theme' }, land: { fillMode: 'frosted' } }, notes);
  assert.equal(c.ocean.mode, 'glass');
  assert.equal(c.ocean.opacity, 1);
  assert.equal(c.ocean.blur, 0);
  assert.equal(c.light.gradient, 'golden');
  assert.equal(c.light.shadowGradient, 'theme');
  assert.equal(c.land.fillMode, 'solid');
  assert.equal(notes.length, 4);
});
test('the gradient library', () => {
  const ids = [...G.GRADIENTS.map(g => g.id)];   // copied out of the vm realm, so deepEqual compares values only
  assert.deepEqual(ids, ['golden', 'dusk', 'twilight', 'aurora', 'ember', 'ice', 'neon', 'mono']);
  for (const g of G.GRADIENTS) assert.ok(g.stops.length >= 2 && g.stops.length <= 3, g.id);
  assert.deepEqual([...G.ENUMS['light.gradient']], ['theme', ...ids]);
  assert.deepEqual([...G.ENUMS['light.shadowGradient']], ['theme', ...ids]);
  const col = G.sanitize({}).colors;
  assert.deepEqual([...G.util.gradientStops('theme', col, 'light')], [col.light, col.glowInner]);
  assert.deepEqual([...G.util.gradientStops('theme', col, 'shadow')], [col.glow, col.background]);
  assert.deepEqual([...G.util.gradientStops('ember', col, 'light')], ['#FFD27A', '#FF6B35', '#7A1E0E']);
  assert.deepEqual([...G.util.gradientStops('nope', col, 'shadow')], [...G.GRADIENTS[1].stops]);
});
test('rampRow interpolates evenly spaced stops', () => {
  const r = G.util.rampRow(['#000000', '#FF0000', '#FFFFFF'], 5);
  assert.equal(r.length, 20);
  assert.deepEqual([...r.slice(0, 4)], [0, 0, 0, 255]);
  assert.deepEqual([...r.slice(4, 8)], [128, 0, 0, 255]);
  assert.deepEqual([...r.slice(8, 12)], [255, 0, 0, 255]);
  assert.deepEqual([...r.slice(16, 20)], [255, 255, 255, 255]);
});
test('sanitizeList fills, clamps, caps and fixes ids', () => {
  const schema = { cap: 2, idPrefix: 'ov', fields: {
    size: { type: 'number', def: 0.12, range: [0.02, 2, 0.01] },
    attach: { type: 'enum', def: 'screen', values: ['screen', 'ring'] },
    fill: { type: 'object', fields: { color: { type: 'color', def: '#FFFFFF' } } } } };
  const notes = [];
  const out = G.util.sanitizeList([{ id: 'ov-1', size: 9 }, { id: 'ov-1', attach: 'nope' }, 'junk', { }], schema, notes, 'overlays');
  assert.equal(out.length, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(out[0])), { id: 'ov-1', size: 2, attach: 'screen', fill: { color: '#FFFFFF' } });
  assert.equal(out[1].id, 'ov-2');
  assert.ok(notes.some(n => /overlays/.test(n)));
});

/* ---- phase 3: overlays in the core ---- */
test('overlays default to [] and items fill from OVERLAY', () => {
  assert.deepEqual([...G.sanitize({}).overlays], []);
  const o = G.sanitize({ overlays: [{ text: 'Hi' }] }).overlays[0];
  assert.equal(o.id, 'ov-1'); assert.equal(o.type, 'text'); assert.equal(o.attach, 'screen');
  assert.equal(o.distance, 1.25); assert.equal(o.angle, 90); assert.equal(o.size, 0.12); assert.equal(o.text, 'Hi');
  assert.equal(o.font, 'inter'); assert.equal(o.weight, 600); assert.equal(o.svg, '');
  assert.deepEqual({ ...o.fill }, { kind: 'solid', color: '#FFFFFF', gradient: 'golden' });
  assert.deepEqual({ ...o.outline }, { preset: 'none', color: '#000000' });
  assert.deepEqual({ ...o.glow }, { preset: 'none', color: '#8FB8FF' });
});
test('overlay fields are clamped, checked and noted', () => {
  const notes = [], o = G.sanitize({ overlays: [{ size: 9, attach: 'orbit', weight: 650, bogus: 1,
    fill: { kind: 'paint', color: 'red', extra: 1 }, text: 'x'.repeat(501) }] }, notes).overlays[0];
  assert.equal(o.size, 2); assert.equal(o.attach, 'screen'); assert.equal(o.weight, 650);
  assert.equal(o.fill.kind, 'solid'); assert.equal(o.fill.color, '#FFFFFF'); assert.equal(o.text, 'Connected worldwide');
  for (const re of [/overlays\[0\]\.size/, /overlays\[0\]\.bogus/, /overlays\[0\]\.fill\.extra/, /overlays\[0\]\.text/]) assert.ok(notes.some(n => re.test(n)), String(re));
  assert.equal(G.sanitize({ overlays: [{ text: 'y'.repeat(500) }] }).overlays[0].text.length, 500);
});
test('at most 12 overlays, with unique ids', () => {
  const c = G.sanitize({ overlays: Array.from({ length: 14 }, () => ({ id: 'a' })) });
  assert.equal(c.overlays.length, 12); assert.equal(new Set(c.overlays.map(o => o.id)).size, 12);
});
test('logos: dropped without a cleaner, cleaned with one, text items never keep svg', () => {
  const G1 = loadBlock('globe-engine', 'AnimatedGlobe'), notes = [];
  assert.equal(G1.sanitize({ overlays: [{ type: 'logo', svg: '<svg/>' }] }, notes).overlays[0].svg, '');
  assert.ok(notes.some(n => /overlays module/.test(n)));
  assert.equal(G1.sanitize({ overlays: [{ type: 'text', svg: '<svg/>' }] }).overlays[0].svg, '');
  G1.use({ name: 'overlays', init() {}, cleanSvg: s => s.replace('<script>x</script>', '') });
  assert.equal(G1.sanitize({ overlays: [{ type: 'logo', svg: '<svg><script>x</script></svg>' }] }).overlays[0].svg, '<svg></svg>');
  const G2 = loadBlock('globe-engine', 'AnimatedGlobe'), n2 = [];
  G2.use({ name: 'overlays', init() {}, cleanSvg() { throw new Error('bad'); } });
  assert.equal(G2.sanitize({ overlays: [{ type: 'logo', svg: '<svg/>' }] }, n2).overlays[0].svg, '');
  assert.ok(n2.some(n => /isn't a usable SVG and was left out/.test(n)));
});
test('every numeric and enum overlay field has a table entry', () => {
  for (const k in G.OVERLAY) if (typeof G.OVERLAY[k] === 'number') assert.ok(G.RANGES['overlays.' + k], k);
  assert.equal(G.ENUMS['overlays.font'].length, 13); assert.equal(G.ENUMS['overlays.font'][3], 'inter');
});
test('overlay ids are plain names: anything else is replaced (final review C2)', () => {
  const c = G.sanitize({ overlays: [{ id: 'y) url(/beacon.svg#f' }, { id: 'ok_1-a' }, { id: 'a b' }, { id: 42 }, { id: 'x'.repeat(65) }] });
  const ids = c.overlays.map(o => o.id);
  assert.equal(ids[1], 'ok_1-a');
  for (const id of ids) assert.match(id, /^[A-Za-z0-9_-]{1,64}$/);
  assert.equal(new Set(ids).size, 5);
});
test('a logo the cleaner rejects is left out with a note (final review M4)', () => {
  const G3 = loadBlock('globe-engine', 'AnimatedGlobe'), notes = [];
  G3.use({ name: 'overlays', init() {}, cleanSvg: s => (s.indexOf('<svg') === 0 ? s : '') });
  assert.equal(G3.sanitize({ overlays: [{ type: 'logo', svg: '<html>no</html>' }] }, notes).overlays[0].svg, '');
  assert.ok(notes.some(n => /overlays\[0\]\.svg" isn't a usable SVG and was left out\./.test(n)), JSON.stringify(notes));
  const n2 = [];
  G3.sanitize({ overlays: [{ type: 'logo', svg: '<svg/>' }] }, n2);
  assert.deepEqual([...n2], []);
});
test('overlay ids that are also object property names are kept', () => {
  const ids = ['constructor', 'toString', '__proto__', 'hasOwnProperty'];
  const c = G.sanitize(JSON.parse(JSON.stringify({ overlays: ids.map(id => ({ id })) })));
  assert.deepEqual([...c.overlays].map(o => o.id), ids);
});

/* ---- phase 4: the timeline section and keyframe rules ---- */
const plainOf = v => JSON.parse(JSON.stringify(v));
test('timeline defaults and interaction.drag', () => {
  const c = G.sanitize({});
  assert.deepEqual(plainOf(c.timeline), { enabled: false, play: 'once', delayPause: 3, intro: 'none', keyframes: [] });
  assert.equal(c.interaction.drag, true);
  const notes = [], d = G.sanitize({ timeline: { play: 'bounce', delayPause: 99 }, interaction: { drag: false } }, notes);
  assert.equal(d.timeline.play, 'once'); assert.equal(d.timeline.delayPause, 30); assert.equal(d.interaction.drag, false);
  assert.equal(notes.length, 2);
});
test('keyframes are validated item by item', () => {
  const notes = [];
  const c = G.sanitize({ timeline: { enabled: true, keyframes: [
    { type: 'zoom', at: 1.2, dur: 1.5, ease: 'easeOut', from: { scale: { rel: 0.3 } }, to: { scale: 'design' } },
    { type: 'warp', at: 0 },
    { type: 'zoom', to: { scale: 'big', bogus: 1 } },
    { type: 'overlayFadeIn', target: 'ov-9' },
    { type: 'theme', to: { colors: { dots: '#12ab34', nope: '#000000', light: 'red' } } }
  ] } }, notes);
  const k = plainOf(c.timeline.keyframes);
  assert.deepEqual(k.map(x => x.id), ['kf-1', 'kf-2', 'kf-3']);
  assert.deepEqual(k[0], { id: 'kf-1', type: 'zoom', at: 1.2, dur: 1.5, ease: 'easeOut', target: '', group: '', from: { scale: { rel: 0.3 } }, to: { scale: 'design' } });
  assert.deepEqual(k[1].to, {}); assert.equal(k[1].from, null);
  assert.deepEqual(k[2].to, { colors: { dots: '#12AB34' } });
  const all = notes.join('\n');
  assert.match(all, /warp/); assert.match(all, /ov-9/); assert.match(all, /bogus/); assert.match(all, /scale/); assert.match(all, /nope/);
});
test('keyframe targets, empty names and the cap', () => {
  const notes = [];
  const c = G.sanitize({ overlays: [{ id: 'a', text: 'Hi' }], timeline: { keyframes: [
    { type: 'overlayStop', target: 'a', at: 2 }, { type: 'zoom', target: 'a', group: null }, { type: 'opacity', target: null, to: { opacity: 0.5 } },
    { type: 'arcs', to: { enabled: true } }, { type: 'flyTo', to: { city: 'Tokyo' } }, { type: 'opacity', to: { opacity: NaN } }, { type: 'zoom', from: 7 }
  ] } }, notes);
  const k = plainOf(c.timeline.keyframes);
  assert.deepEqual(k.map(x => x.target), ['a', '', '', '', '', '', '']);
  assert.equal(k[1].group, ''); assert.deepEqual(k[3].to, { enabled: true }); assert.deepEqual(k[4].to, { city: 'Tokyo' });
  assert.deepEqual(k[5].to, {}); assert.equal(k[6].from, null);
  assert.equal(notes.filter(n => /target|group/.test(n)).length, 0, 'an unused target is cleared quietly: ' + notes.join(' | '));
  const many = G.sanitize({ timeline: { keyframes: Array.from({ length: 70 }, () => ({ type: 'zoom' })) } }, notes);
  assert.equal(many.timeline.keyframes.length, 64);
  assert.match(notes.join('\n'), /at most 64/);
  assert.deepEqual(plainOf(G.sanitize(c).timeline), plainOf(c.timeline), 'a sanitized timeline is unchanged by sanitize');
});
test('a draw keyframe survives sanitize', () => {
  const notes = [], c = G.sanitize({ timeline: { keyframes: [{ type: 'draw', dur: 3, from: { amount: 0, style: 'spiral' }, to: { amount: 'design', style: 'spiral' } }] } }, notes);
  assert.deepEqual(notes, []);
  assert.deepEqual(plainOf(c.timeline.keyframes[0].from), { amount: 0, style: 'spiral' });
  assert.deepEqual(plainOf(c.timeline.keyframes[0].to), { amount: 'design', style: 'spiral' });
  assert.ok(G.ENUMS['timeline.keyframes.type'].includes('draw'));
});
test('flare: defaults, clamps and the motion list', () => {
  assert.deepEqual(plainOf(G.sanitize({}).flare), { enabled: false, intensity: 1, thickness: 0.3, softness: 0.5, gradient: false, underGlow: false, respectSun: true,
    motion: 'flicker', speed: 1, strength: 0.5, detail: 0.5, eruptions: 0.4, eruptionSize: 0.5, angle: 90, seed: 1 });
  assert.deepEqual([G.sanitize({}).colors.flare, G.sanitize({}).colors.flareInner], ['#FFB45C', '#FFF1D6']);
  assert.deepEqual(Object.keys(G.DEFAULT_CONFIG.colors).slice(-2), ['flare', 'flareInner'], 'last, so the thirteen older colors keep their places');
  assert.deepEqual([...G.ENUMS['flare.motion']], ['none', 'flicker', 'breathe', 'solar', 'aurora', 'wind', 'pulse']);
  const notes = [], f = G.sanitize({ flare: { intensity: 9, thickness: 0, speed: 0, strength: 2, angle: 400, seed: 3.6, motion: 'storm', enabled: 'yes' } }, notes).flare;
  assert.deepEqual([f.intensity, f.thickness, f.speed, f.strength, f.angle, f.seed, f.motion, f.enabled], [2, 0.02, 0.1, 1, 360, 4, 'flicker', false]);
  assert.ok(notes.some(n => /flare\.motion/.test(n)) && notes.some(n => /flare\.enabled/.test(n)), notes.join(' | '));
  for (const k of ['intensity', 'thickness', 'softness', 'speed', 'strength', 'detail', 'eruptions', 'eruptionSize', 'angle', 'seed']) assert.ok(G.RANGES['flare.' + k], k);
});
test('a flare keyframe survives sanitize', () => {
  const notes = [], c = G.sanitize({ timeline: { keyframes: [{ type: 'flare', dur: 2, from: { intensity: { rel: 0 } }, to: { intensity: 'design' } }] } }, notes);
  assert.deepEqual(notes, []);
  assert.equal(c.timeline.keyframes[0].type, 'flare');
  assert.deepEqual(plainOf(c.timeline.keyframes[0].from), { intensity: { rel: 0 } });
});
test('a design with the flare on and no flare module says so once', () => {
  const said = [], c = vm.createContext({ console: { info: m => said.push(m), error: console.error, log: console.log } });
  c.window = c;
  vm.runInContext(blockText('globe-engine'), c);
  const H = c.AnimatedGlobe;
  assert.throws(() => H.create(null, {}), /container/);
  assert.deepEqual(said, [], 'flare off: nothing to say');
  for (let i = 0; i < 2; i++) assert.throws(() => H.create(null, { flare: { enabled: true } }), /container/);
  assert.deepEqual(said, ["The flare module isn't loaded, so this globe goes without its flare."]);
});
