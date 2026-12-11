// The flare module's pure half: the motion as functions of a clock (docs/specs/2026-12-11-globe-atmospheric-flare-design.md, 5.5).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBlock } from './load.mjs';

const G = loadBlock('globe-flare', 'AnimatedGlobe', ['globe-engine']);
const F = G.flare, U = F.util;
const plain = v => JSON.parse(JSON.stringify(v));
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, (msg || '') + ' ' + a + ' vs ' + b);
// The designed flare, switched on, with these settings changed.
const fl = more => Object.assign({}, G.sanitize({}).flare, { enabled: true }, more);

test('motions, in the order the shader numbers them', () => assert.deepEqual([...F.MOTIONS], [...G.ENUMS['flare.motion']]));
test('the still pose: no weight or no strength means nothing happens, for every motion', () => {
  for (const m of F.MOTIONS) for (const f of [[fl({ motion: m }), 0], [fl({ motion: m, strength: 0 }), 1]]) for (const t of [0, 1.7, 33.3]) {
    const s = U.signals(f[0], t, f[1], null);
    assert.deepEqual([s.gain, s.reach, s.k, s.rings.length, s.events.length], [1, 1, 0, 0, 0], m + ' at ' + t);
  }
});
test('signals are a pure function of the clock, the settings and the seed', () => {
  for (const m of F.MOTIONS) assert.deepEqual(plain(U.signals(fl({ motion: m }), 12.34, 1, null)), plain(U.signals(fl({ motion: m }), 12.34, 1, null)), m);
  assert.notDeepEqual(plain(U.events(fl({ motion: 'solar', eruptions: 1, seed: 1 }), 50, null)), plain(U.events(fl({ motion: 'solar', eruptions: 1, seed: 2 }), 50, null)));
});
test('flicker: the gain wanders within its bounds, and does wander', () => {
  for (const st of [0.2, 0.5, 1]) {
    let lo = 9, hi = 0;
    for (let t = 0; t < 120; t += 1 / 60) { const g = U.signals(fl({ strength: st }), t, 1, null).gain; lo = Math.min(lo, g); hi = Math.max(hi, g); }
    assert.ok(lo >= 1 - st - 1e-9 && hi <= 1.25, st + ': ' + lo + '..' + hi);
    assert.ok(hi - lo > st * 0.3, 'it moves: ' + (hi - lo));
  }
});
test('breathe: one breath is four seconds of the clock', () => {
  const g = t => U.signals(fl({ motion: 'breathe' }), t, 1, null);
  near(g(1.3).gain, g(5.3).gain); near(g(1.3).reach, g(5.3).reach);
  const gains = [], reaches = []; for (let t = 0; t < 4; t += 0.1) { gains.push(g(t).gain); reaches.push(g(t).reach); }
  assert.ok(Math.max(...gains) - Math.min(...gains) > 0.1 && Math.max(...reaches) - Math.min(...reaches) > 0.1, 'brightness and reach both swell');
});
test('pulse: one to four rings, evenly spaced', () => {
  for (const [detail, n] of [[0, 1], [0.34, 2], [0.67, 3], [1, 4]]) {
    const r = [...U.signals(fl({ motion: 'pulse', detail: detail }), 3.21, 1, null).rings].sort((a, b) => a - b);
    assert.equal(r.length, n); for (const p of r) assert.ok(p >= 0 && p < 1);
    for (let i = 1; i < n; i++) near(r[i] - r[i - 1], 1 / n);
  }
});
test('wind: by the angle, or away from the sun when the sun has a side', () => {
  const w = (angle, sun) => U.signals(fl({ motion: 'wind', angle: angle }), 0, 1, sun).wind;
  near(w(0, null)[0], 0); near(w(0, null)[1], 1); near(w(90, null)[0], 1); near(w(90, null)[1], 0);
  near(w(90, [1, 0, 0])[0], -1); near(w(0, [0, 0.6, 0.8])[1], -1);
  near(w(90, [0.01, 0.01, -1])[0], 1, 'a sun straight behind has no side');
});
test('eruptions: none at 0, never more than six, each one itself for its whole life', () => {
  assert.deepEqual(plain(U.events(fl({ motion: 'solar', eruptions: 0 }), 77, null)), []);
  const f = fl({ motion: 'solar', eruptions: 1, eruptionSize: 0.5 }), seen = new Map();
  for (let t = 0; t < 600; t += 0.05) {
    const ev = U.events(f, t, null);
    assert.ok(ev.length <= 6);
    for (const e of ev) {
      assert.ok(e.age >= 0 && e.age <= 1 && e.size > 0 && e.size <= 0.35 + 1e-9 && (e.kind === 0 || e.kind === 1) && e.angle >= 0 && e.angle < 2 * Math.PI, JSON.stringify(e));
      const was = seen.get(e.id);
      if (was) { assert.deepEqual([e.angle, e.width, e.size, e.kind], was.slice(0, 4)); assert.ok(e.age >= was[4]); }
      seen.set(e.id, [e.angle, e.width, e.size, e.kind, e.age]);
    }
  }
  assert.ok(seen.size > 400 && seen.size < 800, 'about one a second at 1: ' + seen.size);
  const few = new Set(); for (let t = 0; t < 600; t += 0.05) for (const e of U.events(fl({ motion: 'solar', eruptions: 0.1 }), t, null)) few.add(e.id);
  assert.ok(few.size > 25 && few.size < 100, 'about one every 12 seconds at 0.1: ' + few.size);
  const kinds = [...seen.values()].filter(v => v[3] === 1).length / seen.size;
  assert.ok(kinds > 0.2 && kinds < 0.5, 'about one loop in three: ' + kinds);
});
test('eruptions: with a sun that has a side, more of them start on the day side', () => {
  const f = fl({ motion: 'solar', eruptions: 1 }), day = new Set(), all = new Set();
  for (let t = 0; t < 300; t += 0.25) for (const e of U.events(f, t, [1, 0, 0])) { all.add(e.id); if (Math.sin(e.angle) > 0) day.add(e.id); }
  assert.ok(day.size / all.size > 0.6, 'on the sun\'s side: ' + day.size + ' of ' + all.size);
  for (const e of U.events(f, 50, [1, 0, 0])) assert.ok(e.angle >= 0 && e.angle < 2 * Math.PI);
});
test('a clock of a million seconds: finite, and still moving', () => {
  for (const m of F.MOTIONS) {
    const a = U.signals(fl({ motion: m, eruptions: 1 }), 1e6, 1, null), b = U.signals(fl({ motion: m, eruptions: 1 }), 1e6 + 1 / 60, 1, null);
    for (const v of [a.gain, a.reach, a.k, ...a.wind, ...a.rings, ...a.events.flatMap(e => [e.angle, e.width, e.age, e.size])]) assert.ok(isFinite(v), m);
    if (m === 'flicker' || m === 'breathe') assert.notEqual(a.gain, b.gain, m);
    if (m === 'pulse') assert.notEqual(a.rings[0], b.rings[0]);
  }
});
test('extent covers every reach the spec gives', () => {
  const e = more => U.extent(fl(more));
  assert.ok(e({ motion: 'none', thickness: 0.3 }) >= 0.3);
  assert.ok(e({ motion: 'breathe', thickness: 0.3, strength: 1 }) >= 0.45);
  assert.ok(e({ motion: 'solar', thickness: 0.3, detail: 1, eruptionSize: 1 }) >= Math.max(0.3 * 2.8, 0.6));
  assert.ok(e({ motion: 'pulse', thickness: 0.3 }) >= 0.48);
  assert.ok(e({ motion: 'none', thickness: 0.3, underGlow: true }) >= 0.08 + 2.1 * 0.3);
  for (const m of F.MOTIONS) assert.ok(isFinite(e({ motion: m, thickness: 1, strength: 1, detail: 1, eruptionSize: 1, underGlow: true })) && e({ motion: m }) <= 6, m);
});
test('ramp: towards the target, never past it', () => {
  near(U.ramp(0, 1, 0.1, 0.5), 0.2); near(U.ramp(0.95, 1, 0.1, 0.5), 1); near(U.ramp(0.3, 0, 0.1, 0.25), 0); assert.equal(U.ramp(0.3, 1, 0.016, 0), 1);
});
test('the module registers itself', () => assert.ok(G.modules().includes('flare')));
test('step: moves only while asked to, and rests on the still pose', () => {
  let s = { clock: 0, w: 0, shape: 1, shown: 'flicker' };
  for (let i = 0; i < 60; i++) s = U.step(s, fl({ speed: 2 }), true, false, 1 / 60);
  near(s.clock, 2); assert.equal(s.w, 1);
  for (let i = 0; i < 60; i++) s = U.step(s, fl({ speed: 2 }), false, false, 1 / 60);
  near(s.clock, 2, 'the clock stops'); assert.equal(s.w, 0);
  assert.deepEqual(plain(U.step(s, fl({ motion: 'solar' }), true, true, 1 / 60)), { clock: 0, w: 0, shape: 1, shown: 'solar' }, 'reduced motion: the still pose, at once');
});
test('step: a change of motion fades out, switches, fades in, and survives being flipped mid-fade', () => {
  let s = { clock: 5, w: 1, shape: 1, shown: 'flicker' }, seq = [];
  const want = i => (i < 6 ? 'solar' : i < 9 ? 'aurora' : i < 11 ? 'flicker' : 'pulse');   // flipped faster than the 0.25 s fade
  for (let i = 0; i < 90; i++) {
    const was = s;
    s = U.step(s, fl({ motion: want(i) }), true, false, 1 / 60); seq.push(s.shown);
    for (const v of [s.w, s.shape]) assert.ok(v >= 0 && v <= 1 && isFinite(v));
    if (s.shown !== was.shown) assert.ok(s.shape <= 0.1 && s.w <= 0.1, 'a switch happens only once the flare has faded to its base glow');
  }
  assert.deepEqual([s.shown, s.w, s.shape], ['pulse', 1, 1]);
  assert.deepEqual([...new Set(seq)], ['flicker', 'pulse'], 'motions asked for and withdrawn mid-fade are never shown');
});
test('flicker reads as a candle, not a strobe: no frame jumps, and it gutters only now and then', () => {
  const f = fl({ strength: 1 });
  let worst = 0, low = 0, n = 0;
  for (let t = 0; t < 240; t += 1 / 60) {
    const a = U.signals(f, t, 1, null).gain;
    worst = Math.max(worst, Math.abs(a - U.signals(f, t + 1 / 60, 1, null).gain));
    if (a < 0.75) low++;
    n++;
  }
  assert.ok(worst <= 0.12, 'largest step between two frames at full strength: ' + worst);
  assert.ok(low / n > 0.01 && low / n < 0.2, 'the share of the time it is guttering: ' + (low / n));
});
