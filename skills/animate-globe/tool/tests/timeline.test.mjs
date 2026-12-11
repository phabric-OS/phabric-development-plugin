import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBlock } from './load.mjs';

const G = loadBlock('globe-timeline', 'AnimatedGlobe', ['globe-engine']);
const T = G.timeline, U = T.util;
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, (msg || '') + ' ' + a + ' vs ' + b);
// A sanitized design with these keyframes; every keyframe is linear unless it says otherwise.
const design = (kfs, more) => G.sanitize(Object.assign({ globe: { scale: 0.8 }, timeline: { enabled: true, keyframes: kfs.map(k => Object.assign({ ease: 'linear' }, k)) } }, more));
const at = (d, t) => U.stateAt(d.timeline, d, t);

test('the timeline module loads without a DOM and registers itself', () => {
  assert.ok(G.modules().includes('timeline'));
  assert.ok(T.CITIES.length >= 50);
  for (const c of T.CITIES) assert.ok(typeof c.name === 'string' && Math.abs(c.lat) <= 90 && Math.abs(c.lon) <= 180, JSON.stringify(c));
  assert.deepEqual(T.CITIES.map(c => c.name), T.CITIES.map(c => c.name).sort(), 'sorted by name');
});
test('ease: every curve runs from 0 to 1', () => {
  for (const n of G.ENUMS['timeline.keyframes.ease']) { assert.equal(U.ease(n, 0), 0, n); assert.equal(U.ease(n, 1), 1, n); assert.equal(U.ease(n, -1), 0, n); assert.equal(U.ease(n, 2), 1, n); }
  assert.ok(U.ease('easeOut', 0.5) > 0.5); assert.ok(U.ease('easeIn', 0.5) < 0.5); near(U.ease('linear', 0.3), 0.3); near(U.ease('easeInOut', 0.5), 0.5);
  let top = 0;
  for (let u = 0; u <= 1; u += 0.01) top = Math.max(top, U.ease('spring', u));
  assert.ok(top > 1.01, 'spring overshoots: ' + top);
});
test('resolve: a number, the design, or relative to it', () => {
  assert.equal(U.resolve(0.4, 0.8, 'mul'), 0.4);
  assert.equal(U.resolve('design', 0.8, 'mul'), 0.8);
  near(U.resolve({ rel: 0.5 }, 0.8, 'mul'), 0.4);
  near(U.resolve({ rel: 0.1 }, 0.8, 'add'), 0.9);
  assert.equal(U.resolve(true, false, 'set'), true);
});
test('a zoom eases from its from to its to, and holds', () => {
  const d = design([{ type: 'zoom', at: 1, dur: 2, from: { scale: { rel: 0.5 } }, to: { scale: 'design' } }]);
  near(at(d, 0).values['globe.scale'], 0.4); near(at(d, 1).values['globe.scale'], 0.4);
  near(at(d, 2).values['globe.scale'], 0.6); near(at(d, 3).values['globe.scale'], 0.8); near(at(d, 9).values['globe.scale'], 0.8);
  assert.deepEqual(Object.keys(at(d, 2).values), ['globe.scale'], 'only what is driven');
  assert.equal(at(d, 2).face, null); assert.equal(Object.keys(at(d, 2).overlays).length, 0);
});
test('a keyframe without a from starts at the value in effect', () => {
  const d = design([{ type: 'zoom', at: 1, dur: 2, from: { scale: { rel: 0.5 } }, to: { scale: 'design' } }, { type: 'zoom', at: 4, dur: 2, to: { scale: 1.2 } }]);
  near(at(d, 4).values['globe.scale'], 0.8); near(at(d, 5).values['globe.scale'], 1.0); near(at(d, 7).values['globe.scale'], 1.2);
  const e = design([{ type: 'zoom', at: 1, dur: 1, to: { scale: 1.2 } }]);
  near(at(e, 0).values['globe.scale'], 0.8, 'before a first keyframe with no from: the design');
});
test('a later keyframe cuts in from the current value', () => {
  const d = design([{ type: 'zoom', at: 0, dur: 4, from: { scale: 1 }, to: { scale: 2 } }, { type: 'zoom', at: 2, dur: 1, to: { scale: 1 } }]);
  near(at(d, 1).values['globe.scale'], 1.25); near(at(d, 2).values['globe.scale'], 1.5);
  near(at(d, 2.5).values['globe.scale'], 1.25); near(at(d, 3.5).values['globe.scale'], 1);
});
test('values stay in range: a zoom never goes below 0.05', () => {
  const d = design([{ type: 'zoom', at: 0, dur: 1, from: { scale: -4 }, to: { scale: 99 } }]);
  assert.equal(at(d, 0).values['globe.scale'], 0.05); assert.equal(at(d, 1).values['globe.scale'], 3);
});
test('position follows the container mode', () => {
  const k = [{ type: 'position', at: 0, dur: 1, from: { x: { rel: -2 } }, to: { x: 'design', y: 'design' } }];
  const rel = design(k, { globe: { offsetX: 0.5, offsetY: 0.1 } });
  near(at(rel, 0).values['globe.offsetX'], -1.5); near(at(rel, 1).values['globe.offsetX'], 0.5); near(at(rel, 0.5).values['globe.offsetY'], 0.1);
  const fixed = design(k, { container: { position: 'fixed', x: 300, y: 200 } });
  near(at(fixed, 0).values['container.x'], 298); near(at(fixed, 1).values['container.y'], 200);
  assert.equal('globe.offsetX' in at(fixed, 0).values, false);
});
test('overlay keyframes: hidden until begun, faded, paused, stopped', () => {
  const d = design([
    { type: 'overlayFadeIn', target: 'a', at: 1, dur: 1 }, { type: 'overlayPause', target: 'a', at: 3 }, { type: 'overlayFadeOut', target: 'a', at: 4, dur: 2 },
    { type: 'overlayBegin', target: 'b', at: 2 }, { type: 'overlayStop', target: 'b', at: 5 }
  ], { overlays: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }] });
  const o = t => at(d, t).overlays;
  near(o(0).a.alpha, 0); near(o(1.5).a.alpha, 0.5); near(o(2.5).a.alpha, 1); assert.equal(o(2.5).a.paused, false);
  assert.equal(o(3).a.paused, true); near(o(5).a.alpha, 0.5); near(o(7).a.alpha, 0);
  near(o(1).b.alpha, 0); near(o(2).b.alpha, 1); near(o(5).b.alpha, 0);
  assert.equal('c' in o(3), false, 'an overlay with no keyframes is left alone');
});
test('switches change at their time', () => {
  const d = design([{ type: 'arcs', at: 2, to: { enabled: true } }, { type: 'markers', at: 1, from: { show: false }, to: { show: 'design' } }, { type: 'landStyle', at: 3, dur: 5, to: { style: 'solid' } }],
    { markers: { show: true } });
  assert.equal(at(d, 1.9).values['arcs.enabled'], false); assert.equal(at(d, 2).values['arcs.enabled'], true);
  assert.equal(at(d, 0).values['markers.show'], false); assert.equal(at(d, 1).values['markers.show'], true);
  assert.equal(at(d, 2.9).values['land.style'], 'dotsOutline'); assert.equal(at(d, 3).values['land.style'], 'solid');
});
test('rotation speed turns auto-rotation on once it has started', () => {
  const d = design([{ type: 'rotationSpeed', at: 1, dur: 1, from: { speed: { rel: 4 } }, to: { speed: 'design', direction: -1 } }], { interaction: { speed: 0.5 } });
  near(at(d, 0).values['interaction.speed'], 2); assert.equal(at(d, 0).values['globe.preview'], true);
  near(at(d, 1.5).values['interaction.speed'], 1.25); near(at(d, 3).values['interaction.speed'], 0.5);
  assert.equal(at(d, 0.5).values['interaction.direction'], 1); assert.equal(at(d, 1).values['interaction.direction'], -1);
  const e = design([{ type: 'rotationSpeed', at: 1, dur: 1, to: { speed: 1 } }]);
  assert.equal('globe.preview' in at(e, 0.5).values, false); assert.equal(at(e, 1).values['globe.preview'], true);
});
test('theme colors blend, and the rest of the single values ease', () => {
  const d = design([{ type: 'theme', at: 0, dur: 2, from: { colors: { dots: '#000000' } }, to: { colors: { dots: '#FFFFFF', glow: 'design' } } },
    { type: 'opacity', at: 0, dur: 1, from: { opacity: 0 }, to: { opacity: 'design' } }, { type: 'atmosphere', at: 0, dur: 1, from: { intensity: { rel: 0 } }, to: { intensity: 'design' } },
    { type: 'landReveal', at: 0, dur: 2, from: { amount: 0 }, to: { amount: 1 } }, { type: 'light', at: 0, dur: 2, from: { azimuth: { rel: -90 } }, to: { azimuth: 'design', elevation: 40 } }]);
  const v = at(d, 1).values;
  assert.equal(v['colors.dots'], '#808080'); assert.equal(v['colors.glow'], d.colors.glow);
  near(v.opacity, 1); near(at(d, 0.5).values.opacity, 0.5); near(at(d, 0.5).values['atmosphere.intensity'], 0.5); near(v.reveal, 0.5);
  near(v['light.azimuth'], 260); near(v['light.elevation'], 30);
});
test('light keyframes in time mode set the clock', () => {
  const d = design([{ type: 'light', at: 0, dur: 2, from: { timeOfDay: 6 }, to: { timeOfDay: 18.5 } }], { light: { enabled: true, mode: 'time' } });
  assert.equal(at(d, 0).values['light.clock'], '06:00'); assert.equal(at(d, 2).values['light.clock'], '18:30'); assert.equal(at(d, 1).values['light.clock'], '12:15');
  assert.equal(at(d, 1).values['light.now'], false); assert.equal(at(d, 1).values['light.animate'], false);
});
test('face: the rotation in force, with its progress', () => {
  const d = design([{ type: 'rotation', at: 1, dur: 2, to: { lat: 10, lon: { rel: 90 } } }, { type: 'flyTo', at: 5, dur: 1, from: { lat: 0, lon: 0 }, to: { city: 'tokyo' } }], { globe: { latitude: 5, longitude: 20 } });
  assert.equal(at(d, 0.5).face, null);
  const f = at(d, 2).face;
  near(f.u, 0.5); assert.deepEqual({ ...f.to }, { lat: 10, lon: 110 }); assert.equal(f.from, null); assert.equal(typeof f.id, 'string');
  assert.equal(at(d, 3.5).face, null, 'between rotations the globe is left to itself');
  const g = at(d, 5.5).face, tokyo = T.CITIES.find(c => c.name === 'Tokyo');
  assert.deepEqual({ ...g.to }, { lat: tokyo.lat, lon: tokyo.lon }); assert.deepEqual({ ...g.from }, { lat: 0, lon: 0 }); assert.notEqual(g.id, f.id);
  const first = design([{ type: 'rotation', at: 1, dur: 1, from: { lon: { rel: 180 } }, to: { lat: 'design', lon: 'design' } }], { globe: { latitude: 5, longitude: 20 } });
  const pre = at(first, 0).face;
  assert.deepEqual({ ...pre.to }, { lat: 5, lon: 200 }, 'before a first rotation with a from, the globe faces the from'); near(pre.u, 1);
});
test('zero lengths, same starts and odd input never give NaN', () => {
  const d = design([{ type: 'zoom', at: 1, dur: 0, to: { scale: 1.2 } }, { type: 'zoom', at: 1, dur: 0, to: { scale: 0.6 } }, { type: 'opacity', at: 0, dur: 0, from: { opacity: 0 }, to: {} },
    { type: 'position', at: 2, dur: 1, to: {} }, { type: 'theme', at: 0, dur: 1, to: { colors: {} } }, { type: 'rotation', at: 0, dur: 0, to: {} }, { type: 'zoom', at: 600, dur: 60, to: { scale: 1 } }]);
  near(at(d, 0.99).values['globe.scale'], 0.8); near(at(d, 1).values['globe.scale'], 0.6, 'the later of two at the same time wins');
  for (let t = 0; t <= 10; t += 0.05) {
    const s = at(d, t);
    for (const k in s.values) assert.ok(typeof s.values[k] !== 'number' || Number.isFinite(s.values[k]), k + ' at ' + t);
    if (s.face) assert.ok(Number.isFinite(s.face.u) && Number.isFinite(s.face.to.lat) && Number.isFinite(s.face.to.lon), 'face at ' + t);
  }
});
test('duration and instant types', () => {
  assert.equal(U.duration(G.sanitize({}).timeline), 0);
  assert.equal(U.duration(design([{ type: 'zoom', at: 1, dur: 2 }, { type: 'arcs', at: 4, dur: 9, to: { enabled: true } }]).timeline), 4, 'a switch has no length');
  assert.equal(U.isInstant('overlayStop'), true); assert.equal(U.isInstant('landStyle'), true); assert.equal(U.isInstant('zoom'), false); assert.equal(U.isInstant('overlayFadeIn'), false);
});
test('a time-of-day keyframe on a design that follows the clock pins the date too', () => {
  const now = design([{ type: 'light', at: 0, dur: 2, from: { timeOfDay: { rel: -6 } }, to: { timeOfDay: 'design' } }], { light: { enabled: true, mode: 'time', now: true } });
  const v = at(now, 1).values;
  assert.match(v['light.date'], /^\d{4}-\d\d-\d\d$/); assert.equal(v['light.now'], false); assert.match(v['light.clock'], /^\d\d:\d\d$/);
  const set = design([{ type: 'light', at: 0, dur: 2, to: { timeOfDay: 18 } }], { light: { enabled: true, mode: 'time', now: false, date: '2026-03-20', clock: '12:00' } });
  assert.equal('light.date' in at(set, 1).values, false, 'a design with its own date keeps it');
});

/* ---- playback, on a stand-in for the engine's module context ---- */
import vm from 'node:vm';
import { blockText } from './load.mjs';
function playback() {
  const c = vm.createContext({ console }); c.window = c;
  vm.runInContext(blockText('globe-engine'), c);
  const real = c.AnimatedGlobe; let mod = null;
  c.AnimatedGlobe = Object.assign(Object.create(real), { use: m => { mod = m; } });
  vm.runInContext(blockText('globe-timeline'), c);
  return { E: real, init: mod.init };
}
// A running timeline: rig(config, options) -> { design, s (the engine state it reads), over, views, tl (the API), run(seconds) }.
function rig(config, options) {
  const { E, init } = playback(), r = { design: E.sanitize(config), s: { lat: 0, lon: 0, still: false, hovering: false, dragging: false, inputs: 0 }, over: {}, views: [], seen: [] };
  const ctx = { options: options || {}, canvas: { style: { opacity: '' } }, design: () => r.design, config: () => r.design, state: () => r.s, wake() {},
    override(k, v) { if (v === undefined) delete r.over[k]; else r.over[k] = v; }, value: k => r.over[k],
    view(lat, lon) { r.s.lat = lat; r.s.lon = lon; r.views.push(lon); } };
  const inst = init(ctx);
  r.tl = inst.api.timeline;
  r.run = secs => { for (let i = 0; i < Math.round(secs * 60); i++) { inst.frame(1 / 60); r.seen.push(Object.assign({}, r.over)); } };
  return r;
}
const lin = k => Object.assign({ ease: 'linear' }, k);
test('manual: a timeline switched off before any play lets go of its overlays', () => {
  const r = rig({ overlays: [{ id: 'a', text: 'A' }], timeline: { enabled: true, keyframes: [lin({ type: 'overlayStop', target: 'a', at: 1 })] } }, { timeline: 'manual' });
  assert.equal(r.over['overlay:a'].alpha, 0, 'held hidden at rest');
  r.design.timeline.enabled = false; r.run(0.1);
  assert.deepEqual(Object.keys(r.over), []);
});
test('a loop switched to Once while a visitor has it paused ends instead of sticking', () => {
  for (const when of ['paused', 'waiting']) {
    const r = rig({ timeline: { enabled: true, play: 'loop', delayPause: 5, keyframes: [lin({ type: 'zoom', at: 0, dur: 4, from: { scale: 0.5 }, to: { scale: 'design' } })] } });
    r.run(0.5); r.s.hovering = true; r.run(0.2);
    assert.equal(r.tl.state().state, 'paused');
    if (when === 'waiting') { r.s.hovering = false; r.run(0.2); assert.equal(r.tl.state().state, 'waiting'); }
    r.design.timeline.play = 'once'; r.s.hovering = false; r.run(1);
    assert.equal(r.tl.state().state, 'ended', when); assert.deepEqual(Object.keys(r.over), [], when);
  }
});
test('a seek to the very end lands a rotation that ends there, and a skip by a visitor does not', () => {
  const kf = [lin({ type: 'rotation', at: 0, dur: 1, to: { lat: 0, lon: 40 } })];
  const r = rig({ timeline: { enabled: true, keyframes: kf } }, { timeline: 'manual' });
  r.tl.seek(0.5); r.run(0.05); near(r.s.lon, 20);
  r.tl.seek(1); r.run(0.05); near(r.s.lon, 40, 'after a seek to the end');
  const v = rig({ timeline: { enabled: true, keyframes: kf } });
  v.run(0.5); const lon = v.s.lon; v.s.inputs = 1; v.run(0.5);
  assert.equal(v.tl.state().state, 'ended'); near(v.s.lon, lon, 'a visitor who takes over keeps the view');
});
test('the ease into the design carries a time of day along instead of snapping it', () => {
  const r = rig({ light: { enabled: true, mode: 'time', now: false, date: '2026-03-20', clock: '12:00' }, timeline: { enabled: true, keyframes: [lin({ type: 'light', at: 0, dur: 0.5, to: { timeOfDay: 18 } })] } });
  r.run(1.5);
  assert.equal(r.tl.state().state, 'ended'); assert.deepEqual(Object.keys(r.over), []);
  const clocks = r.seen.map(o => o['light.clock']).filter(Boolean), mins = clocks.map(c => +c.slice(0, 2) * 60 + +c.slice(3));
  assert.ok(mins.includes(18 * 60), 'reached 18:00');
  const after = mins.slice(mins.lastIndexOf(18 * 60) + 1);
  assert.ok(after.length > 10 && after.some(m => m > 13 * 60 && m < 17 * 60), 'eases back through the afternoon: ' + clocks.slice(-8).join(' '));
  assert.ok(after.every((m, i) => i === 0 || m <= after[i - 1]), 'never jumps forward');
});
test('a design that follows the clock reads the time in its own time zone', () => {
  const k = [lin({ type: 'light', at: 0, dur: 2, to: { timeOfDay: 'design' } })], mins = zone => {
    const d = design(k, { light: { enabled: true, mode: 'time', now: true, zone: zone } }), c = at(d, 0).values['light.clock'];
    return +c.slice(0, 2) * 60 + +c.slice(3);
  };
  const gap = ((mins('Pacific/Kiritimati') - mins('Pacific/Pago_Pago')) % 1440 + 1440) % 1440;   // UTC+14 and UTC-11: 25 hours apart
  assert.ok(Math.abs(gap - 60) <= 1, 'gap in minutes: ' + gap);
});

/* ---- draw keyframes ---- */
test('draw: the amount eases and the style is a name', () => {
  const d = design([{ type: 'draw', at: 0, dur: 2, from: { amount: 0, style: 'sweep' }, to: { amount: 'design', style: 'sweep' } }]);
  near(at(d, 0).values.draw, 0); near(at(d, 1).values.draw, 0.5); near(at(d, 2).values.draw, 1);
  assert.equal(at(d, 1).values.drawStyle, 'sweep');
  assert.equal(U.designValue(d, 'draw'), 1); assert.equal(U.designValue(d, 'drawStyle'), 1);
});
test('draw: a later keyframe can run it back in another style, and the other switches stay booleans', () => {
  const d = design([{ type: 'draw', at: 0, dur: 1, from: { amount: 0, style: 'line' }, to: { amount: 1, style: 'line' } },
    { type: 'draw', at: 2, dur: 1, to: { amount: 0, style: 'ripple' } }, { type: 'arcs', at: 0, to: { enabled: true } }]);
  near(at(d, 1.5).values.draw, 1); assert.equal(at(d, 1.5).values.drawStyle, 'line');
  near(at(d, 2.5).values.draw, 0.5); assert.equal(at(d, 2.5).values.drawStyle, 'ripple');
  assert.equal(at(d, 1).values['arcs.enabled'], true);
  near(at(design([{ type: 'draw', at: 0, dur: 1, ease: 'spring', from: { amount: 0, style: 'line' }, to: { amount: 1, style: 'line' } }]), 0.3).values.draw, 1, 'a spring cannot overshoot the finished globe');
});
test('draw: without its module the timeline says so once', () => {
  const said = [], c = vm.createContext({ console: { info: m => said.push(m), error: console.error, log: console.log } });
  c.window = c;
  vm.runInContext(blockText('globe-engine'), c); vm.runInContext(blockText('globe-timeline'), c);
  const H = c.AnimatedGlobe, kf = [{ type: 'draw', dur: 1, from: { amount: 0, style: 'line' }, to: { amount: 1, style: 'line' } }];
  const mk = k => H.sanitize({ timeline: { enabled: true, keyframes: k } });
  const plainTl = mk([{ type: 'opacity', from: { opacity: 0 }, to: { opacity: 1 } }]);
  H.timeline.util.stateAt(plainTl.timeline, plainTl, 0.5);
  assert.deepEqual(said, [], 'no draw keyframe: nothing to say');
  for (let i = 0; i < 2; i++) { const d = mk(kf); H.timeline.util.stateAt(d.timeline, d, 0.5); H.timeline.util.stateAt(d.timeline, d, 0.6); }
  assert.deepEqual(said, ["The draw module isn't loaded, so this globe goes without its draw."]);
});
test('flare: the intensity eases, relative to the design', () => {
  const d = design([{ type: 'flare', at: 0, dur: 2, from: { intensity: { rel: 0 } }, to: { intensity: 'design' } }], { flare: { enabled: true, intensity: 1.4 } });
  near(at(d, 0).values['flare.intensity'], 0); near(at(d, 1).values['flare.intensity'], 0.7); near(at(d, 2).values['flare.intensity'], 1.4);
});
