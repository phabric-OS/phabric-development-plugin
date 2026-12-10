// Dev-only: browser checks for the draw module and the Draw intros, imported into the designer page from the dev server.
// run(names) -> { pass, fail: [{ name, message }] }. Browser only: no Node APIs.
// `reduced-motion` needs reduced motion emulated; every other check needs it off.
const G = () => window.AnimatedGlobe, D = () => window.GlobeDesigner;
const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
const eq = (a, b, msg) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error((msg || 'values differ') + ': ' + x + ' !== ' + y); };
const frames = (n = 2) => new Promise(r => { const f = () => (n-- <= 0 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 4000, what = 'condition') => { const t = performance.now(); while (!fn()) { if (performance.now() - t > ms) throw new Error('timed out waiting for ' + what); await frames(1); } };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Each globe's module context, by its host element: a probe module that does nothing else.
const ctxs = new Map();
G().use({ name: 'probeDraw', init: ctx => { ctxs.set(ctx.host, ctx); return {}; } });

// Grid, coastlines and dots, nothing else that makes light inside the disc, and a far side that does not show: what is
// lit is what the draw has drawn on the face.
const BASE = { globe: { scale: 0.8, fit: 'contain', offsetX: 0, offsetY: 0, preview: false, latitude: 20, longitude: 10, grid: true, gridBack: 0, backside: 0 },
  land: { style: 'dotsOutline', detail: 0.2 }, light: { enabled: false }, markers: { show: false } };
const deep = (a, b) => { const o = Object.assign({}, a); for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' ? deep(a[k], b[k]) : b[k]; return o; };
const SIZE = 400;
// A globe in its own 400 px box at DPR 1. Resolves { globe, el, ctx } once its land is drawn and has stopped fading in.
async function mount(cfg, options) {
  const m = await start(cfg, options);
  try { await settle(m); } catch (e) { gone(m); throw e; }
  return m;
}
// The land fades in for 0.8 s after `ready`, easing out, so its last steps are slower than one level of a pixel in a
// tenth of a second. Waits the fade out, then until three frames a moment apart are the same to the last bit.
async function settle(m) {
  await wait(900);
  let a = await pixels(m), run = 0;
  for (let i = 0; i < 40; i++) {
    await wait(100);
    const b = await pixels(m);
    run = differ(a, b, 0) === 0 ? run + 1 : 0;
    if (run >= 2) return;
    a = b;
  }
  throw new Error('the globe did not come to rest');
}
function start(cfg, options) {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;width:' + SIZE + 'px;height:' + SIZE + 'px';
  document.body.append(el);
  return new Promise((resolve, reject) => {
    let globe = null, done = false;
    const end = (fn, v) => { if (!done) { done = true; clearTimeout(timer); fn(v); } };
    const timer = setTimeout(() => end(reject, new Error('the globe did not reach ready')), 8000);
    const onStatus = s => {
      if (s.state === 'ready') setTimeout(() => end(resolve, { globe: globe, el: el, ctx: ctxs.get(el) }), 60);
      else if (s.state === 'error') end(reject, new Error('status error: ' + s.message));
    };
    globe = G().create(el, deep(BASE, cfg || {}), Object.assign({ maxDpr: 1, onStatus: onStatus }, options || {}));
  });
}
const gone = m => { if (!m) return; m.globe.destroy(); ctxs.delete(m.el); m.el.remove(); };
const st = m => m.globe.timeline.state();
const drawKf = (style, more) => Object.assign({ type: 'draw', at: 0, dur: 2, ease: 'linear', from: { amount: 0, style: style }, to: { amount: 'design', style: style } }, more);
const withTl = (kfs, more) => deep({ timeline: { enabled: true, keyframes: kfs } }, more || {});
const MANUAL = { timeline: 'manual' };
const seek = async (m, t) => { m.globe.timeline.seek(t); await frames(3); };

/* ---- pixels ---- */
async function pixels(m) {
  const blob = await new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('no snapshot')), 6000); m.globe.snapshot(b => { clearTimeout(t); res(b); }); });
  const bmp = await createImageBitmap(blob), c = document.createElement('canvas');
  c.width = bmp.width; c.height = bmp.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(bmp, 0, 0);
  return { w: c.width, h: c.height, data: g.getImageData(0, 0, c.width, c.height).data };
}
// How many pixels inside the globe's disc are lit: brighter than the ocean and the page behind it.
function lit(p, m) {
  const r = m.globe.getStats().radius * 0.97, cx = p.w / 2, cy = p.h / 2, d = p.data;
  let n = 0;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > r * r) continue;
    const i = (y * p.w + x) * 4;
    if (Math.max(d[i], d[i + 1], d[i + 2]) > 40) n++;
  }
  return n;
}
const ink = async m => lit(await pixels(m), m);
// The share of pixels that differ between two frames by more than a little.
function differ(a, b, tol = 24) {
  if (a.w !== b.w || a.h !== b.h) return 1;
  let n = 0;
  for (let i = 0; i < a.data.length; i += 4) if (Math.abs(a.data[i] - b.data[i]) > tol || Math.abs(a.data[i + 1] - b.data[i + 1]) > tol || Math.abs(a.data[i + 2] - b.data[i + 2]) > tol) n++;
  return n / (a.data.length / 4);
}
const same = (a, b, what) => { const s = differ(a, b); ok(s <= 0.003, what + ': ' + (s * 100).toFixed(2) + '% of the pixels differ'); };

// The finished globe of a design, and the same design with nothing drawn on it, measured once per design.
const refs = new Map();
async function reference(more) {
  const key = JSON.stringify(more || {});
  if (!refs.has(key)) {
    const full = await mount(more);
    let p, n, e;
    try { p = await pixels(full); n = lit(p, full); } finally { gone(full); }
    const empty = await mount(deep(more || {}, { globe: { grid: false } }));
    try { empty.ctx.override('reveal', 0); await frames(3); e = await ink(empty); } finally { gone(empty); }
    refs.set(key, { pixels: p, ink: n, empty: e });
  }
  return refs.get(key);
}

/* ---- uniforms ---- */
function uniform(m, prog, name) {
  const gl = m.ctx.gl;
  m.ctx.P[prog].use();
  const p = gl.getParameter(gl.CURRENT_PROGRAM), loc = gl.getUniformLocation(p, name);
  if (!loc) return null;
  const v = gl.getUniform(p, loc);
  return typeof v === 'number' ? v : Array.from(v);
}
const UNIFORMS = [['line', 'uDrawL'], ['line', 'uSet'], ['dot', 'uDrawD'], ['surface', 'uDrawK'], ['surface', 'uDrawM'], ['surface', 'uDrawC']];
const mode = m => Math.round(uniform(m, 'surface', 'uDrawM')[0]);
function finished(m, what) {
  eq(uniform(m, 'line', 'uDrawL'), [0, 0], what + ': hidden lines');
  eq(uniform(m, 'dot', 'uDrawD'), 0, what + ': hidden dots');
  eq(uniform(m, 'surface', 'uDrawK'), [0, 0, 0, 0], what + ': hidden opacity');
  eq(uniform(m, 'surface', 'uDrawM').slice(0, 3), [0, 0, 0], what + ': mask');
}
function drag(el, dx) {
  const c = el.querySelector('canvas'), r = c.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const ev = (type, px) => c.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'mouse', button: 0, buttons: 1, clientX: px, clientY: y }));
  ev('pointerdown', x); ev('pointermove', x + dx / 2); ev('pointermove', x + dx); ev('pointerup', x + dx);
}
// Runs fn while console.error is collected, and returns what was said.
async function errorsDuring(fn) {
  const own = console.error, said = [];
  console.error = (...a) => { said.push(a.map(String).join(' ')); };
  try { await fn(); } finally { console.error = own; }
  return said;
}

// Runs fn while the three shaders the draw module changes are the engine's own: a module that breaks each changed
// shader makes the engine build its own source instead. What the engine says about that is expected, and kept quiet.
async function unpatched(fn) {
  G().use({ name: 'drawBreaker', init: () => ({}), glsl: s => (/uDraw[LDK]/.test(s) ? s + '\nthis is not glsl;' : s) });
  try { await errorsDuring(fn); } finally { G().use({ name: 'drawBreaker', init: () => ({}) }); }
}
// Designs that between them use every path the patch touches: each land style, glass, the far side, the sun and its
// city lights and sheen, markers.
const LOOKS = {
  dots: { land: { style: 'dots' } }, outline: { land: { style: 'outline' } }, solid: { land: { style: 'solid' } }, dotsOutline: {},
  halftone: { land: { style: 'halftone' } }, hex: { land: { style: 'hex' } }, hatch: { land: { style: 'hatch' } }, contour: { land: { style: 'contour' } }, mesh: { land: { style: 'mesh' } },
  glass: { ocean: { mode: 'glass' }, land: { style: 'solid', fillMode: 'glass' }, globe: { gridBack: 0.4, backside: 0.3 } },
  farSide: { globe: { gridBack: 0.4, backside: 0.3 } },
  lit: { light: { enabled: true, mode: 'manual', cityLights: true, sheen: true }, markers: { show: true }, globe: { gridBack: 0.4, backside: 0.06 } }
};
const count = (a, b) => Math.round(differ(a, b, 0) * a.w * a.h);

const STYLES = ['line', 'spiral', 'stipple', 'sweep', 'poles', 'ripple', 'scatter'];
const checks = {
  // The promise the whole module rests on: with nothing being drawn, a globe whose shaders the module has changed is
  // the same picture, to the last bit of every pixel, as one built from the engine's own shaders (which is what an
  // export without a draw carries).
  async 'patch-at-rest'() {
    ok(!still(), 'this check needs reduced motion off');
    const own = {};
    await unpatched(async () => {
      for (const k in LOOKS) {
        const m = await mount(LOOKS[k]);
        try {
          eq([uniform(m, 'line', 'uDrawL'), uniform(m, 'dot', 'uDrawD'), uniform(m, 'surface', 'uDrawK')], [null, null, null], k + ': these shaders should be the engine\'s own');
          own[k] = await pixels(m);
        } finally { gone(m); }
      }
    });
    const bad = [];
    let control = -1;
    for (const k in LOOKS) {
      const m = await mount(LOOKS[k]);
      try {
        ok(uniform(m, 'surface', 'uDrawK') !== null && uniform(m, 'line', 'uDrawL') !== null && uniform(m, 'dot', 'uDrawD') !== null, k + ': the shaders are not the changed ones');
        const n = count(await pixels(m), own[k]);
        if (n) bad.push(k + ': ' + n + ' px');
        if (k === 'dotsOutline') {                                   // and the comparison can see a draw: one that is nearly done differs
          m.ctx.override('drawStyle', 'ripple'); m.ctx.override('draw', 0.66); await frames(3);
          control = count(await pixels(m), own[k]);
        }
      } finally { gone(m); }
    }
    eq(bad, [], 'pixels that differ between the changed shaders and the engine\'s own');
    ok(control > 20, 'the comparison did not see a draw that is nearly done: ' + control + ' px');
  },
  // The draw on designs other than the plain one: a far side that shows, halftone dots, the sun with city lights, glass.
  async 'other-designs'() {
    ok(!still(), 'this check needs reduced motion off');
    const cases = { farSide: [LOOKS.farSide, true], halftone: [deep(LOOKS.halftone, { globe: { gridBack: 0.4, backside: 0.3 } }), true],
      lit: [{ light: { enabled: true, mode: 'manual', cityLights: true }, globe: { gridBack: 0.4, backside: 0.06 } }, true], glass: [LOOKS.glass, false] };
    for (const name in cases) {
      const look = cases[name][0], blank = cases[name][1], ref = await reference(look);
      for (const style of ['line', 'stipple', 'ripple']) {
        const m = await mount(withTl([drawKf(style)], look), MANUAL), what = name + ', ' + style;
        try {
          await seek(m, 0);
          const a = await ink(m);
          // glass land blurs what is behind it whether or not it is drawn yet, so there the start is only "less"
          if (blank) ok(a <= ref.empty + ref.ink * 0.015, what + ': lit at the start: ' + a + ' (an empty globe: ' + ref.empty + ', a finished one: ' + ref.ink + ')');
          await seek(m, 1);
          const b = await ink(m);
          ok(b > a + ref.ink * 0.02, what + ': no more is lit at half of the draw than at its start: ' + b + ' vs ' + a);
          eq(m.globe.getStats().status, 'ready', what + ': status');
          await seek(m, 2);
          finished(m, what + ' at the end');
          eq(count(await pixels(m), ref.pixels), 0, what + ': pixels that differ from the design at the end');
        } finally { gone(m); }
      }
    }
  },
  // A loop: the draw runs, the timeline eases back to its start, and it runs again, with no value going astray.
  async 'loop'() {
    ok(!still(), 'this check needs reduced motion off');
    const m = await mount(withTl([drawKf('ripple', { dur: 0.8 })], { timeline: { play: 'loop' } }));
    try {
      const seen = [], t0 = performance.now();
      let runs = 0, low = true;
      await until(() => {
        const u = uniform(m, 'surface', 'uDrawM'), all = u.concat(uniform(m, 'line', 'uDrawL'), uniform(m, 'dot', 'uDrawD'), uniform(m, 'surface', 'uDrawK'));
        seen.push([Math.round(u[0]), +u[1].toFixed(2), all.every(isFinite)]);
        if (low && u[1] < 0.2) { low = false; runs++; } else if (!low && u[1] > 0.8) low = true;   // hidden part: high at the start of a run, low at its end
        return runs >= 3 || performance.now() - t0 > 9000;
      }, 10000, 'three runs of the loop');
      ok(runs >= 3, 'the draw did not run three times in a loop: ' + runs + ' (' + JSON.stringify(seen.slice(-8)) + ')');
      ok(seen.every(s => s[2] && (s[0] === 4 || s[0] === 0) && s[1] >= 0 && s[1] <= 1), 'a value went astray: ' + JSON.stringify(seen.filter(s => !(s[2] && (s[0] === 4 || s[0] === 0))).slice(0, 6)));
      eq(m.globe.getStats().status, 'ready', 'status');
    } finally { gone(m); }
  },
  async 'compiles'() {
    ok(!still(), 'this check needs reduced motion off');
    const m = await mount(withTl([drawKf('line')]), MANUAL);
    try {
      eq(m.globe.getStats().status, 'ready', 'status');
      ok(G().modules().includes('draw'), 'the draw module is not registered');
      for (const u of UNIFORMS) ok(uniform(m, u[0], u[1]) !== null, 'the ' + u[0] + ' program has no ' + u[1]);
      eq([...G().draw.STYLES], STYLES, 'styles');
    } finally { gone(m); }
  },
  // A design with a timeline that draws nothing ends exactly as the design, with every draw uniform at rest.
  async 'no-draw-unchanged'() {
    const ref = await reference();
    const m = await mount(withTl([{ type: 'opacity', at: 0, dur: 1, ease: 'linear', from: { opacity: 0 }, to: { opacity: 'design' } }]), MANUAL);
    try {
      await seek(m, 0.5); finished(m, 'midway');
      await seek(m, 1); finished(m, 'at the end');
      same(await pixels(m), ref.pixels, 'the end of a timeline without a draw');
    } finally { gone(m); }
    const plain = await mount();
    try { finished(plain, 'no timeline'); same(await pixels(plain), ref.pixels, 'two globes of one design'); } finally { gone(plain); }
  },
  // Sweep and ripple cross the face the visitor sees first, and give it most of the draw (0.7 of it): the face is
  // clearly unfinished at half of the draw, and done by 0.72. (Done but for the cap round the near pole: the view is
  // tilted 20 degrees, so a sweep still has the far side's meridians to cross there.)
  async 'face-first'() {
    const ref = await reference();
    for (const style of ['sweep', 'ripple']) {
      const m = await mount(withTl([drawKf(style)]), MANUAL);
      try {
        await seek(m, 1);
        const a = await ink(m);
        ok(a < ref.ink * 0.95, style + ': the face is already drawn at half of the draw (' + a + ' of ' + ref.ink + ')');
        await seek(m, 1.44);
        const b = await ink(m);
        ok(b >= ref.ink * 0.97, style + ': the face is not drawn by 0.72 of the draw (' + b + ' of ' + ref.ink + ')');
      } finally { gone(m); }
    }
  },
  // A design with no grid, no coastlines and no dots: the styles that draw by count have nothing to count, and fade instead.
  async 'no-ink-design'() {
    const more = { globe: { grid: false }, land: { style: 'solid', outline: false } }, ref = await reference(more);
    ok(ref.ink > 1000, 'the solid land should be lit: ' + ref.ink);
    for (const style of ['line', 'stipple', 'sweep']) {
      const m = await mount(withTl([drawKf(style)], more), MANUAL);
      try {
        await seek(m, 0);
        const a = await ink(m);
        ok(a <= ref.ink * 0.02, style + ': lit at the start: ' + a + ' of ' + ref.ink);
        await seek(m, 2);
        eq(st(m).state, 'ended', style + ': state at the end'); finished(m, style + ' at the end');
        same(await pixels(m), ref.pixels, style + ': the end');
      } finally { gone(m); }
    }
  },
  // A second draw keyframe that runs back in another style: the mask is the style of the keyframe that is running.
  async 'second-style'() {
    const m = await mount(withTl([drawKf('sweep', { dur: 1 }), drawKf('poles', { at: 1, dur: 1, from: null, to: { amount: 0.3, style: 'poles' } })]), MANUAL);
    try {
      await seek(m, 0.5); eq(mode(m), 2, 'mask in the first (sweep)');
      await seek(m, 1.5);
      const u = uniform(m, 'surface', 'uDrawM');
      eq(Math.round(u[0]), 3, 'mask in the second (poles)');
      ok(Math.abs(u[1] - 0.35) < 0.02, 'hidden part midway back: ' + u[1]);
      await seek(m, 1.999);
      ok(Math.abs(uniform(m, 'surface', 'uDrawM')[1] - 0.7) < 0.02, 'hidden part at the end of the second');
    } finally { gone(m); }
  },
  // A module whose glsl breaks a shader: the engine builds its own source instead, the globe still starts, and a Draw
  // shows the finished globe and says why.
  async 'fallback'() {
    ok(!still(), 'this check needs reduced motion off');
    const ref = await reference();
    let m = null;
    G().use({ name: 'drawBreaker', init: () => ({}), glsl: s => (s.indexOf('uPatMix') >= 0 ? s.replace('void main() {', 'void main() { this is not glsl;') : s) });
    try {
      const said = await errorsDuring(async () => { m = await mount(withTl([drawKf('sweep')]), MANUAL); await seek(m, 0.6); });
      eq(m.globe.getStats().status, 'ready', 'status with a broken shader patch');
      eq(uniform(m, 'surface', 'uDrawK'), null, 'the surface program should be the engine\'s own');
      ok(said.some(s => s.indexOf('could not patch the engine\'s shaders') >= 0), 'the draw module did not say that it is off: ' + JSON.stringify(said).slice(0, 300));
      same(await pixels(m), ref.pixels, 'a Draw without its shaders');
    } finally {
      G().use({ name: 'drawBreaker', init: () => ({}) });
      gone(m);
    }
    const after = await mount(withTl([drawKf('sweep')]), MANUAL);
    try { ok(uniform(after, 'surface', 'uDrawK') !== null, 'the patch did not come back once the breaking module was gone'); } finally { gone(after); }
  },
  // A visitor drags midway through a draw: the timeline hands over to its end, and the draw finishes in its own style.
  async 'skip-keeps-style'() {
    ok(!still(), 'this check needs reduced motion off');
    const m = await mount(withTl([drawKf('ripple', { dur: 3 })]));
    try {
      await until(() => st(m).t > 0.9 || st(m).state !== 'playing', 4000, 'the draw to be under way');
      eq(st(m).state, 'playing', 'state before the drag'); eq(mode(m), 4, 'mask before the drag');
      drag(m.el, 40);
      const seen = [];
      await until(() => { const u = uniform(m, 'surface', 'uDrawM'), l = uniform(m, 'line', 'uDrawL'); seen.push([Math.round(u[0]), l[0], l[1]]); return st(m).state === 'ended' && Math.round(u[0]) === 0; }, 3000, 'the draw to finish after the drag');
      ok(seen.every(s => (s[0] === 4 || s[0] === 0) && s[1] === 0 && s[2] === 0), 'the draw left its style on the way: ' + JSON.stringify(seen.slice(0, 12)));
      ok(seen.filter(s => s[0] === 4).length >= 3, 'the hand-over should take some frames in the ripple: ' + JSON.stringify(seen.slice(0, 12)));
      finished(m, 'after the hand-over');
    } finally { gone(m); }
  },
  async 'restore'() {
    ok(!still(), 'this check needs reduced motion off');
    const m = await mount(withTl([drawKf('sweep')]), MANUAL);
    try {
      await seek(m, 0.8);
      const before = await pixels(m), u = uniform(m, 'surface', 'uDrawM');
      ok(lit(before, m) > 500, 'something should be drawn before the loss');
      const ext = m.ctx.gl.getExtension('WEBGL_lose_context');
      ok(!!ext, 'this browser cannot lose a context on request');
      await errorsDuring(async () => {
        ext.loseContext(); await wait(200);
        eq(m.globe.getStats().status, 'error', 'status while lost');
        ext.restoreContext();
        await until(() => m.globe.getStats().status === 'ready', 6000, 'the globe to come back');
      });
      await settle(m);
      eq(uniform(m, 'surface', 'uDrawM').map(v => +v.toFixed(4)), u.map(v => +v.toFixed(4)), 'the mask after the restore');
      same(await pixels(m), before, 'the held draw after the restore');
    } finally { gone(m); }
  },
  // needs reduced motion emulated
  async 'reduced-motion'() {
    ok(still(), 'this check needs reduced motion emulated');
    const ref = await reference();
    for (const style of ['line', 'ripple']) {
      const m = await mount(withTl([drawKf(style, { dur: 3 })]));
      try {
        eq(st(m).state, 'ended', style + ': state'); finished(m, style);
        same(await pixels(m), ref.pixels, style + ': the first frames under reduced motion');
        m.globe.timeline.play(); await frames(3);
        eq(st(m).state, 'ended', style + ': state after play()'); finished(m, style + ' after play()');
      } finally { gone(m); }
    }
  }
};
// Each style: nothing drawn at the start, part of it midway, and the design itself at the end.
for (const style of STYLES) checks['style-' + style] = async () => {
  ok(!still(), 'this check needs reduced motion off');
  const ref = await reference();
  ok(ref.ink > 3000, 'the finished globe should be well lit: ' + ref.ink);
  const m = await mount(withTl([drawKf(style)]), MANUAL);
  try {
    await seek(m, 0);
    const a = await ink(m);
    ok(Math.abs(a - ref.empty) <= ref.ink * 0.01, 'lit at the start: ' + a + ' (an empty globe: ' + ref.empty + ', a finished one: ' + ref.ink + ')');
    await seek(m, 0.8);
    const b = await ink(m);
    ok(b > a + ref.ink * 0.03 && b < ref.ink * 0.97, 'lit at 0.4 of the draw: ' + b + ' (start ' + a + ', finished ' + ref.ink + ')');
    await seek(m, 1.4);
    const c = await ink(m);
    ok(c >= b, 'less is drawn at 0.7 than at 0.4: ' + c + ' < ' + b);
    await seek(m, 2);
    eq(st(m).state, 'ended', 'state at the end'); finished(m, 'at the end');
    same(await pixels(m), ref.pixels, 'the end of the draw');
  } finally { gone(m); }
};

/* ---- the designer ---- */
const $ = id => document.getElementById(id);
const conf = () => D().config;
const kfs = () => conf().timeline.keyframes;
const shown = el => !!el && !el.closest('[hidden]') && el.getClientRects().length > 0;
// The designer back at its defaults, with the drawer open and nothing selected.
async function fresh() {
  $('btn-reset').click();
  for (const t of document.querySelectorAll('#toasts .toast')) t.remove();
  if (!shown($('tl'))) $('tl-toggle').click();
  if ($('tl').classList.contains('is-collapsed')) $('tl-collapse').click();
  await wait(450); await frames(2);
}
const intro = async id => { document.querySelector('#tl-intro [data-intro="' + id + '"]').click(); await frames(2); };
const NAMES = { drawLine: 'Draw: Single line', drawSpiral: 'Draw: Spiral', drawStipple: 'Draw: Stipple', drawSweep: 'Draw: Sweep', drawPoles: 'Draw: Pole to pole', drawRipple: 'Draw: Ripple', drawScatter: 'Draw: Scatter' };
const styleSelect = () => $('kf-card').querySelector('select[aria-label="Style"]');
const pick = async (sel, v) => { sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true })); await frames(2); };
const selectKf = async type => { const k = kfs().find(x => x.type === type); document.querySelector('#tl .tl-bar[data-id="' + k.id + '"]').click(); await frames(2); return k.id; };
const press = (target, key) => target.dispatchEvent(new KeyboardEvent('keydown', { key: key, bubbles: true, cancelable: true }));
const types = () => kfs().map(k => k.type + ':' + k.group);
const brackets = () => [...document.querySelectorAll('#tl .tl-bracket')].map(b => b.textContent);
const lastToast = () => [...document.querySelectorAll('#toasts .toast')].pop();
Object.assign(checks, {
  async 'intro-menu'() {
    await fresh();
    const items = [...document.querySelectorAll('#tl-intro [data-intro]')].map(b => [b.getAttribute('data-intro'), b.textContent]);
    eq(items.filter(i => i[0].indexOf('draw') === 0 && i[0] !== 'drawOn'), Object.keys(NAMES).map(id => [id, NAMES[id]]), 'the Draw entries');
    ok(items.some(i => i[0] === 'drawOn' && i[1] === 'Draw on'), 'Draw on is still there');
    for (const id in NAMES) {
      await intro(id);
      const t = conf().timeline;
      eq([t.enabled, t.intro], [true, id], 'timeline after ' + id);
      eq(t.keyframes.map(k => k.type + ':' + k.group), ['draw:intro', 'markers:intro', 'arcs:intro'], id + ': keyframes');
      eq($('tl-intro').querySelector('summary').textContent.trim(), NAMES[id], 'menu label');
      eq([...document.querySelectorAll('#tl .tl-bracket')].map(b => b.textContent), [NAMES[id]], 'bracket');
      ok([...document.querySelectorAll('#tl .tl-lane-name')].some(l => l.textContent === 'Draw'), id + ': no Draw lane');
    }
    await intro('none');
    eq(kfs().length, 0, 'keyframes after None');
  },
  async 'card-style'() {
    await fresh();
    await intro('drawSweep');
    const id = await selectKf('draw');
    ok(shown(styleSelect()), 'the card of a Draw has no Style select');
    eq([...styleSelect().options].map(o => o.text), ['Single line', 'Spiral', 'Stipple', 'Sweep', 'Pole to pole', 'Ripple', 'Scatter'], 'styles offered');
    eq(styleSelect().value, 'sweep', 'style shown');
    await pick(styleSelect(), 'ripple');
    const k = kfs().find(x => x.id === id);
    eq([k.from.style, k.to.style, k.from.amount, k.to.amount], ['ripple', 'ripple', 0, 'design'], 'the keyframe after the choice');
    eq(styleSelect().value, 'ripple', 'style shown after the choice');
    await selectKf('markers');
    ok(!styleSelect(), 'a Markers keyframe has a Style select');
  },
  async 'add-draw'() {
    await fresh();
    const item = document.querySelector('#tl-add [data-type="draw"]');
    ok(!!item && item.textContent === 'Draw', 'no Draw entry under + Keyframe');
    item.click(); await frames(2);
    const k = kfs()[0];
    eq([kfs().length, k.type, k.group, k.at, k.dur], [1, 'draw', '', 0, 2], 'the new keyframe');
    eq([k.from, k.to], [{ amount: 0, style: 'line' }, { amount: 1, style: 'line' }], 'its values');
    eq(conf().timeline.enabled, true, 'timeline on');
    ok(shown(styleSelect()) && styleSelect().value === 'line', 'the card shows the style');
  },
  // Deleting a Draw intro's draw keyframe deletes the whole intro, by the Delete key or the card's Delete: its markers
  // and arcs, the bracket and the menu's name go too, and Undo brings all of it back. A hand-made keyframe stays.
  async 'delete-intro'() {
    await fresh();
    document.querySelector('#tl-add [data-type="atmosphere"]').click(); await frames(2);
    const ids = Object.keys(NAMES), full = ['draw:intro', 'markers:intro', 'arcs:intro', 'atmosphere:'];
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      await intro(id);
      eq(types(), full, id + ': keyframes');
      const k = await selectKf('draw');
      if (i % 2) $('kf-card').querySelector('[data-act="delete"]').click();
      else press(document.querySelector('#tl .tl-bar[data-id="' + k + '"]'), 'Delete');
      await frames(2);
      const how = id + (i % 2 ? ', by the card' : ', by the key');
      eq(types(), ['atmosphere:'], how + ': keyframes left');
      eq([conf().timeline.intro, brackets(), $('tl-intro').querySelector('summary').textContent.trim()], ['none', [], 'Intro'], how + ': intro, bracket and menu');
      const t = lastToast();
      ok(t && t.textContent.indexOf(NAMES[id] + ' intro deleted, with its 3 keyframes.') === 0, how + ': toast ' + (t && t.textContent));
      t.querySelector('button').click(); await frames(2);
      eq([types(), conf().timeline.intro, brackets()], [full, id, [NAMES[id]]], how + ': after Undo');
    }
    // a Draw intro's markers go alone, and a hand-made draw goes alone: the intro stays
    await selectKf('markers');
    $('kf-card').querySelector('[data-act="delete"]').click(); await frames(2);
    eq([types(), brackets()], [['draw:intro', 'arcs:intro', 'atmosphere:'], [NAMES[ids[ids.length - 1]]]], 'after deleting its markers');
    document.querySelector('#tl-add [data-type="draw"]').click(); await frames(2);
    $('kf-card').querySelector('[data-act="delete"]').click(); await frames(2);
    eq([types(), brackets()], [['draw:intro', 'arcs:intro', 'atmosphere:'], [NAMES[ids[ids.length - 1]]]], 'after deleting a hand-made draw');
    await intro('none');
  },
  async 'export-module'() {
    await fresh();
    const has = c => D().engineSource(c).indexOf("name: 'draw'") >= 0;
    ok(!has(conf()), 'the draw module is in a plain export');
    await intro('fade');
    ok(!has(conf()) && D().engineSource(conf()).indexOf("name: 'timeline'") > 0, 'a timeline without a draw should carry the timeline module only');
    await intro('drawSpiral');
    const src = D().engineSource(conf()), t = src.indexOf("name: 'timeline'"), d = src.indexOf("name: 'draw'");
    ok(t > 0 && d > t, 'order: timeline, then draw: ' + [t, d].join());
    ok(src.indexOf('uDrawM') > 0 && src.indexOf('// segments past the drawn part') < 0, 'the patch is carried and its comments are not');
    const off = Object.assign(conf(), { timeline: Object.assign(conf().timeline, { enabled: false }) });
    ok(!has(off), 'exported for a timeline that is off');
    await intro('none');
  }
});

export async function run(names) {
  const out = { pass: 0, fail: [] };
  for (const name of names || Object.keys(checks)) {
    try { if (!checks[name]) throw new Error('no such check'); await checks[name](); out.pass++; }
    catch (e) { out.fail.push({ name: name, message: String(e && e.message || e) }); }
  }
  return out;
}
export { checks };
