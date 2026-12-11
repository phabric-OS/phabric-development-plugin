// The flare module's pure half: the motion as functions of a clock (docs/specs/2026-12-11-globe-atmospheric-flare-design.md, 5.5).
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { loadBlock, loadSource, blockText } from './load.mjs';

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

// ---- after the whole-branch review ----
test('eruptions: one that starts is seen from its start to its end, however often they start', () => {
  const STEP = 0.05, YOUNG = STEP / 2 + 1e-9;                       // a life is 2 to 4 seconds, so an age moves 0.0125 to 0.025 a step
  let most = 0, born = 0;
  for (const seed of [1, 2, 3, 7, 42, 99, 500, 1234]) {
    const f = fl({ motion: 'solar', eruptions: 1, seed: seed }), flying = new Map();
    for (let i = 0; i <= 12000; i++) {
      const t = i * STEP, list = U.events(f, t, null), now = new Map(list.map(e => [e.id, e.age]));
      most = Math.max(most, list.length);
      for (const [id, age] of flying) if (!now.has(id)) {
        assert.ok(age >= 1 - YOUNG, 'seed ' + seed + ' at ' + t.toFixed(2) + ' s: eruption ' + id + ' vanished at ' + age.toFixed(3) + ' of its life');
        flying.delete(id);
      }
      for (const [id, age] of now) {
        if (!flying.has(id)) { born++; if (i > 0) assert.ok(age <= YOUNG, 'seed ' + seed + ' at ' + t.toFixed(2) + ' s: eruption ' + id + ' appeared at ' + age.toFixed(3) + ' of its life'); }
        flying.set(id, age);
      }
    }
  }
  assert.ok(most <= 6, 'never more than six in flight: ' + most);
  assert.ok(born > 8 * 600 * 0.85 && born < 8 * 600 * 1.15, 'still about one a second at 1: ' + (born / 4800).toFixed(3) + ' a second');
});
// One frame at 60 a second moves the clock by speed / 60: the largest change of the whole ring's brightness between two frames.
const worstStep = (f, seconds) => {
  let worst = 0, lo = Infinity, hi = -Infinity, was = U.signals(f, 0, 1, null).gain;
  for (let i = 1; i <= seconds * 60; i++) { const g = U.signals(f, i * f.speed / 60, 1, null).gain; worst = Math.max(worst, Math.abs(g - was)); lo = Math.min(lo, g); hi = Math.max(hi, g); was = g; }
  return { worst: worst, swing: hi - lo };
};
test('flicker stays a candle at every speed: a higher speed never makes it strobe', () => {
  for (const speed of [0.1, 0.5, 1, 1.5, 2, 3]) for (const seed of [1, 9, 77]) {
    const r = worstStep(fl({ strength: 1, speed: speed, seed: seed }), 120);
    assert.ok(r.worst <= 0.12, 'speed ' + speed + ', seed ' + seed + ': largest step between two frames ' + r.worst.toFixed(3));
  }
  const calm = s => U.signals(fl({ strength: 1, detail: 1, speed: s }), 3, 1, null).calm;
  assert.deepEqual([calm(0.1), calm(1), calm(2), calm(3)].map(v => +v.toFixed(4)), [1, 1, 0.5, 0.3333], 'what the shader damps its fast parts by');
});
test('pulse rings never strobe: no ring flashes in one frame, and rings that leave often flash faintly', () => {
  for (const detail of [0, 0.34, 0.67, 1]) for (const speed of [0.5, 1, 2, 3]) {
    const f = fl({ motion: 'pulse', strength: 1, detail: detail, speed: speed }), rings = U.signals(f, 1, 1, null).rings.length, rate = rings * speed / 2.4;
    const r = worstStep(f, 20), what = rings + ' rings at speed ' + speed + ' (' + rate.toFixed(2) + ' a second)';
    assert.ok(r.worst <= 0.12, what + ': largest step between two frames ' + r.worst.toFixed(3));
    if (rate > 3) assert.ok(r.swing <= 0.15, what + ': the ring\'s brightness swings by ' + r.swing.toFixed(3));
    if (rate <= 2) assert.ok(r.swing > 0.2, what + ': the rim no longer brightens as a ring leaves (' + r.swing.toFixed(3) + ')');
  }
});

// The module itself, run without a browser: the engine's context is stood in for, and the graphics context keeps the
// uniforms it is sent. run.cfg and run.state are the design and the engine's state, to change between frames.
function runner(design) {
  const ctx = vm.createContext({ console, TextEncoder, TextDecoder, atob, btoa, Blob, structuredClone });
  ctx.window = ctx;
  const E = loadSource(blockText('globe-engine'), 'AnimatedGlobe', ctx), use = E.use;
  let mod = null;
  E.use = m => { if (m.name === 'flare') mod = m; return use(m); };
  loadSource(blockText('globe-flare'), 'AnimatedGlobe', ctx);
  const sent = {}, cfg = E.sanitize(design), state = { cx: 200, cy: 200, R: 100, W: 400, H: 400, sunView: [0.5, 0.5, 0.7], still: false, hovering: false, dragging: false };
  const gl = new Proxy({}, { get: (t, k) => (k === 'getUniformLocation' ? (p, n) => n : k === 'getProgramParameter' ? () => true : k === 'isContextLost' ? () => false
    : /^uniform\d/.test(k) ? (n, ...v) => { sent[n] = v.length === 1 && v[0].length ? [...v[0]] : v; } : () => ({})) });
  const hooks = mod.init({ gl: gl, config: () => cfg, state: () => state, value: () => undefined, color: () => [1, 0.5, 0.2], override() {} });
  // one frame: [whether the module asks the engine to keep drawing, the uniforms it sent (none when it drew nothing)]
  const frame = () => { const busy = hooks.frame(1 / 60); for (const k in sent) delete sent[k]; hooks.under(gl); return [busy, Object.assign({}, sent)]; };
  return { cfg: cfg, state: state, frame: frame, frames(n) { let last; for (let i = 0; i < n; i++) last = frame(); return last; } };
}
test('the running module: enabled and motion flipped faster than their eases stay in range and end as last asked', () => {
  const run = runner({ globe: { preview: true }, flare: { enabled: true, motion: 'solar', strength: 1, gradient: true, underGlow: true } }), f = run.cfg.flare;
  let seed = 7, drew = 0;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    if (rand() < 0.2) f.enabled = !f.enabled;
    if (rand() < 0.15) f.motion = F.MOTIONS[Math.floor(rand() * 7)];
    if (rand() < 0.1) f.gradient = !f.gradient;
    if (rand() < 0.1) f.underGlow = !f.underGlow;
    const u = run.frame()[1];
    if (!u.uLook) continue;
    drew++;
    for (const n in u) for (const v of u[n]) assert.ok(Number.isFinite(v), 'frame ' + i + ': ' + n + ' holds ' + v);
    for (const [what, v, top] of [['flare on', u.uLook[0], f.intensity], ['gradient', u.uLook[3], 1], ['under glow', u.uUnder[2], 1], ['respect sun', u.uSun[3], 1], ['k', u.uSig[2], f.strength], ['shape', u.uMot[3], 1]])
      assert.ok(v >= 0 && v <= top + 1e-9, 'frame ' + i + ': ' + what + ' is ' + v);
  }
  assert.ok(drew > 200, 'the flare was drawn in ' + drew + ' of 900 frames');
  Object.assign(f, { enabled: true, motion: 'pulse', gradient: false, underGlow: true });
  const [busy, u] = run.frames(180);
  assert.deepEqual([u.uLook[0], u.uLook[3], u.uUnder[2], u.uMot[0], u.uMot[3], u.uSig[2]], [f.intensity, 0, 1, F.MOTIONS.indexOf('pulse'), 1, 1], 'three seconds on: on, no gradient, under glow, Pulse rings in full');
  assert.equal(busy, true, 'with Preview on it keeps moving');
  f.enabled = false;
  assert.deepEqual(run.frames(60), [false, {}], 'a second after it is switched off: nothing drawn, and no frame asked for');
});
test('the running module: it moves for Preview, a pointer over the globe or a drag, rests without, and holds still for reduced motion', () => {
  const run = runner({ globe: { preview: false }, flare: { enabled: true, motion: 'breathe', strength: 1, speed: 2 } });
  const clock = () => run.frame()[1].uMot[1], k = () => run.frame()[1].uSig[2];
  assert.equal(run.frames(60)[0], false, 'at rest it asks for no frame');
  const t0 = clock();
  assert.equal(clock(), t0, 'and its clock stands');
  for (const why of ['hovering', 'dragging']) {
    const before = clock();
    run.state[why] = true;
    assert.equal(run.frames(30)[0], true, why + ': it asks for frames');
    near(clock() - before, 31 * 2 / 60, why + ': 31 frames at speed 2 move the clock by 31 sixtieths of two seconds');
    assert.ok(k() > 0.9, why + ': in full motion after half a second (' + k() + ')');
    run.state[why] = false;
    assert.equal(run.frames(60)[0], false, why + ' over: it comes to rest');
    assert.equal(k(), 0, why + ' over: the still pose');
  }
  run.cfg.globe.preview = true;
  assert.equal(run.frames(30)[0], true, 'Preview: it asks for frames');
  run.state.still = true;
  const [busy, u] = run.frames(3);
  assert.deepEqual([busy, u.uSig[2], u.uSig[0], u.uSig[1], u.uMot[1]], [false, 0, 1, 1, 0], 'reduced motion, with Preview on: the still pose, the clock at 0, no frame asked for');
});
test('extent: over a sweep of settings and clocks, no channel reaches beyond it', () => {
  let checked = 0;
  for (const motion of F.MOTIONS) for (const thickness of [0.02, 0.3, 1]) for (const strength of [0, 0.5, 1]) for (const detail of [0, 1]) for (const eruptionSize of [0, 1]) for (const speed of [0.1, 1, 3]) {
    const f = fl({ motion: motion, thickness: thickness, strength: strength, detail: detail, eruptionSize: eruptionSize, eruptions: 1, speed: speed }), far = U.extent(f, false);
    const what = JSON.stringify({ motion, thickness, strength, detail, eruptionSize, speed });
    for (let i = 0; i < 120; i++) {
      const s = U.signals(f, i * 0.173, 1, null);
      assert.ok(s.reach * thickness <= far + 1e-9, what + ': the halo reaches ' + (s.reach * thickness) + ' radii, the extent is ' + far);
      for (const p of s.rings) assert.ok(1.6 * thickness * p <= far + 1e-9, what + ': a ring at ' + (1.6 * thickness * p) + ' radii, the extent is ' + far);
      for (const e of s.events) assert.ok(e.size <= far + 1e-9, what + ': an eruption ' + e.size + ' radii high, the extent is ' + far);
      checked++;
    }
    assert.ok(U.extent(f, true) >= far && U.extent(f, true) >= 0.08 + 2.1 * thickness, what + ': the under glow fits too');
  }
  assert.ok(checked > 40000);
});
