// Dev-only: browser checks for the flare module (the Atmospheric Flare), imported into the designer page from the dev server.
// run(names) -> { pass, fail: [{ name, message }] }. Browser only: no Node APIs.
// Checks that end in `-still` need reduced motion emulated; `no-bleed-dpr2` needs a device pixel ratio of 2 or more;
// every other check needs reduced motion off.
const G = () => window.AnimatedGlobe, D = () => window.GlobeDesigner;
const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
const eq = (a, b, msg) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error((msg || 'values differ') + ': ' + x + ' !== ' + y); };
const frames = (n = 2) => new Promise(r => { const f = () => (n-- <= 0 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 4000, what = 'condition') => { const t = performance.now(); while (!fn()) { if (performance.now() - t > ms) throw new Error('timed out waiting for ' + what); await frames(1); } };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const moving = () => ok(!still(), 'this check needs reduced motion off');

// A probe module: keeps each globe's module context by its host element, counts the hooks it is given, and can read
// one pixel's alpha after every drawn frame. With breakShader set, the next globe's flare shader will not compile.
const ctxs = new Map(), logs = new Map();
let breakShader = false;
G().use({ name: 'probeFlare', init: ctx => {
  const log = { under: 0, draw: 0, sameGl: true, program: null, watch: null, alpha: [] }, gl = ctx.gl;
  ctxs.set(ctx.host, ctx); logs.set(ctx.host, log);
  if (breakShader) { const own = gl.shaderSource; gl.shaderSource = (s, src) => own.call(gl, s, src.indexOf('uColIn') >= 0 ? src + '\nthis is not glsl;' : src); }
  return {
    under(g) { log.under++; if (g !== gl) log.sameGl = false; log.program = g.getParameter(g.CURRENT_PROGRAM); },
    draw(g) {
      log.draw++;
      if (log.watch) { const px = new Uint8Array(4); g.readPixels(log.watch[0], log.watch[1], 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); log.alpha.push(px[3]); }
    }
  };
} });

const BASE = { globe: { scale: 0.8, fit: 'contain', offsetX: 0, offsetY: 0, preview: false, latitude: 20, longitude: 10, grid: true, gridBack: 0, backside: 0 },
  land: { style: 'dotsOutline', detail: 0.2 }, light: { enabled: false }, markers: { show: false } };
const deep = (a, b) => { const o = Object.assign({}, a); for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' ? deep(a[k], b[k]) : b[k]; return o; };
const FLARE = { flare: { enabled: true, motion: 'none' } };
// The flare at its widest and brightest, with everything that could leak switched on.
const HEAVY = { flare: { enabled: true, motion: 'none', gradient: true, underGlow: true, intensity: 2, thickness: 1 } };
// Nothing but the flare makes a pixel: no page behind, no water, no grid, no markers (hide() takes the land away too).
const BARE = { globe: { grid: false, backgroundTransparent: true }, ocean: { mode: 'clear' } };

// A globe in its own box (400 px unless size says otherwise) at DPR 1. Resolves { globe, el, ctx, log } once its land
// is drawn and it has come to rest. target: a canvas of the test's own, inside el.
async function mount(cfg, options, size, canvas) {
  const m = await start(cfg, options, size, canvas);
  try { await settle(m, 900); } catch (e) { gone(m); throw e; }
  return m;
}
// Waits until three frames a moment apart are the same to the last bit. first: milliseconds to wait before looking
// (the land fades in for 0.8 s after `ready`).
async function settle(m, first) {
  if (first) await wait(first);
  let a = await pixels(m), run = 0;
  for (let i = 0; i < 40; i++) {
    await wait(80);
    const b = await pixels(m);
    run = same(a, b) ? run + 1 : 0;
    if (run >= 2) return;
    a = b;
  }
  throw new Error('the globe did not come to rest');
}
function box(size) {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;width:' + (size || 400) + 'px;height:' + (size || 400) + 'px';
  document.body.append(el);
  return el;
}
function start(cfg, options, size, canvas) {
  const el = canvas ? canvas.parentElement : box(size);
  return new Promise((resolve, reject) => {
    let globe = null, done = false;
    const end = (fn, v) => { if (!done) { done = true; clearTimeout(timer); fn(v); } };
    const timer = setTimeout(() => end(reject, new Error('the globe did not reach ready')), 8000);
    const onStatus = s => {
      if (s.state === 'ready') setTimeout(() => end(resolve, { globe: globe, el: el, ctx: ctxs.get(el), log: logs.get(el) }), 60);
      else if (s.state === 'error') end(reject, new Error('status error: ' + s.message));
    };
    globe = G().create(canvas || el, deep(BASE, cfg || {}), Object.assign({ maxDpr: 1, onStatus: onStatus }, options || {}));
  });
}
const gone = m => { if (!m) return; m.globe.destroy(); ctxs.delete(m.el); logs.delete(m.el); m.el.remove(); };
// Changes the design and waits for every ease to finish.
const set = async (m, patch) => { m.globe.update(patch); await wait(650); await settle(m); };
// Takes the land away, so nothing is drawn inside the disc.
const hide = async m => { m.ctx.override('reveal', 0); await frames(3); };

/* ---- pixels ---- */
async function pixels(m) {
  const blob = await new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('no snapshot')), 6000); m.globe.snapshot(b => { clearTimeout(t); res(b); }); });
  const bmp = await createImageBitmap(blob), c = document.createElement('canvas');
  c.width = bmp.width; c.height = bmp.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(bmp, 0, 0);
  return { w: c.width, h: c.height, data: g.getImageData(0, 0, c.width, c.height).data };
}
function same(a, b) {
  if (a.w !== b.w || a.h !== b.h) return false;
  const x = new Uint32Array(a.data.buffer), y = new Uint32Array(b.data.buffer);
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
  return true;
}
// Where the globe is in a snapshot: its center (from the top-left) and radius, in device pixels.
const geo = m => { const s = m.ctx.state(); return { cx: s.cx, cy: s.H - s.cy, R: s.R, W: s.W, H: s.H }; };
// fn(distance from the globe's center in pixels, index of the pixel's first byte, x, y) for every pixel.
function each(p, g, fn) { for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) fn(Math.hypot(x + 0.5 - g.cx, y + 0.5 - g.cy), (y * p.w + x) * 4, x, y); }
// How many pixels differ at all between two frames, among those pick(distance, x, y) takes.
function diffs(a, b, g, pick) {
  ok(a.w === b.w && a.h === b.h, 'two frames of different sizes');
  let n = 0;
  each(a, g, (d, i, x, y) => { if (pick(d, x, y) && (a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2] || a.data[i + 3] !== b.data[i + 3])) n++; });
  return n;
}
const inside = g => d => d < g.R - 1, outside = g => d => d > g.R + 1;
// Alpha along a line out from the center, as [distance in pixels, alpha], nearest first. deg: 0 is up, clockwise.
// Takes a band three pixels wide, so no stretch of the line is without a pixel.
function ray(p, g, deg, from, to) {
  const a = deg * Math.PI / 180, ux = Math.sin(a), uy = -Math.cos(a), got = new Map();
  for (let t = from; t <= to; t += 0.5) for (let s = -1; s <= 1; s++) {
    const x = Math.floor(g.cx + ux * t - uy * s), y = Math.floor(g.cy + uy * t + ux * s);
    if (x >= 0 && y >= 0 && x < p.w && y < p.h) got.set(y * p.w + x, [Math.hypot(x + 0.5 - g.cx, y + 0.5 - g.cy), p.data[(y * p.w + x) * 4 + 3]]);
  }
  return [...got.values()].sort((m, n) => m[0] - n[0]);
}
// Runs fn while console.error is collected, and returns what was said.
async function errorsDuring(fn) {
  const own = console.error, said = [];
  console.error = (...a) => { said.push(a.map(String).join(' ')); };
  try { await fn(); } finally { console.error = own; }
  return said;
}
// The flare on against the flare off in one globe: no pixel more than one pixel inside the edge may differ, and
// pixels outside must.
async function noBleed(m, what) {
  const g = geo(m), on = await pixels(m);
  await set(m, { flare: { enabled: false } });
  const off = await pixels(m);
  await set(m, { flare: { enabled: true } });
  eq(diffs(on, off, g, inside(g)), 0, what + ': pixels inside the globe that the flare changed');
  ok(diffs(on, off, g, outside(g)) > 100, what + ': the flare drew nothing outside the edge');
}
// The flare ends before the distance extent() gives, so the quad sized from it cuts nothing off: no pixel is lit past
// it, and none in the last pixel and a half before it is more than barely lit (the quad has two pixels to spare).
async function withinExtent(m, what) {
  const p = await pixels(m), g = geo(m), f = m.globe.getConfig().flare, far = g.R * (1 + G().flare.util.extent(f)) + 2;
  let beyond = 0, cut = 0, lit = 0;
  each(p, g, (d, i) => { const a = p.data[i + 3]; if (!a) return; if (d > far) beyond++; else if (d > far - 1.5 && a > 1) cut++; else if (d > g.R + 1) lit++; });
  what += ' (extent ' + (far - g.R).toFixed(1) + ' px)';
  ok(far < Math.hypot(g.W, g.H) / 2 - 20, what + ': the box is too small to see past the extent');
  eq([beyond, cut], [0, 0], what + ': pixels lit past the extent, and pixels cut off at it');
  ok(lit > 100, what + ': the flare drew nothing');
}
// What must hold along one line for the Still motion (spec 5.4): nothing inside, the brightest point at the edge,
// and no rise from there outward. Returns what is wrong, or ''.
function crisp(line, R) {
  const bleed = line.find(s => s[0] <= R - 1.5 && s[1] > 0);
  if (bleed) return 'alpha ' + bleed[1] + ' at ' + (bleed[0] - R).toFixed(2) + ' px';
  let top = 0;
  for (let i = 1; i < line.length; i++) if (line[i][1] > line[top][1]) top = i;
  if (!line[top][1]) return 'no flare on the line';
  if (Math.abs(line[top][0] - R) > 1.5) return 'brightest (' + line[top][1] + ') at ' + (line[top][0] - R).toFixed(2) + ' px from the edge';
  for (let i = top + 1; i < line.length; i++) if (line[i][1] > line[i - 1][1] + 1) return 'alpha rises from ' + line[i - 1][1] + ' to ' + line[i][1] + ' at ' + (line[i][0] - R).toFixed(2) + ' px';
  return '';
}

const checks = {
  async 'compiles'() {
    let m = null;
    const said = await errorsDuring(async () => { m = await mount(FLARE); });
    try {
      eq(m.globe.getStats().status, 'ready', 'status');
      ok(G().modules().includes('flare'), 'the flare module is not registered');
      eq(said, [], 'console errors');
      const g = geo(m), on = await pixels(m);
      await set(m, { flare: { enabled: false } });
      ok(diffs(on, await pixels(m), g, outside(g)) > 200, 'the flare drew nothing outside the edge');
    } finally { gone(m); }
  },
  // The core's side of the bargain: the hook runs once for every drawn frame, with the globe's own context, and
  // ctx.color() gives a color as the engine has it.
  async 'under-hook'() {
    const m = await mount(FLARE);
    try {
      ok(m.log.under > 0 && m.log.under === m.log.draw && m.log.sameGl, 'under() calls: ' + JSON.stringify([m.log.under, m.log.draw, m.log.sameGl]));
      const was = [m.log.under, m.log.draw];
      await pixels(m);                                               // a snapshot draws one frame
      eq([m.log.under - was[0], m.log.draw - was[1]], [1, 1], 'hooks in one drawn frame');
      eq(Array.from(m.ctx.color('flare')).map(v => Math.round(v * 255)), [255, 180, 92], 'ctx.color("flare")');
      eq(Array.from(m.ctx.color('flareInner')).map(v => Math.round(v * 255)), [255, 241, 214], 'ctx.color("flareInner")');
    } finally { gone(m); }
  },
  // A design with its flare off is, to the last bit of every pixel, the picture an engine without the module draws
  // (which is what its export carries).
  async 'off-unchanged'() {
    const looks = { plain: {}, clear: BARE, atmosphere: { atmosphere: { enabled: true, underGlow: true, gradient: true }, light: { enabled: true } },
      'settings but off': { flare: { enabled: false, intensity: 2, thickness: 1, underGlow: true, motion: 'solar' } } }, real = {};
    for (const k in looks) { const m = await mount(looks[k]); try { real[k] = await pixels(m); } finally { gone(m); } }
    G().use({ name: 'flare', init: () => ({}) });                    // an engine without the module
    const bad = [];
    try {
      for (const k in looks) { const m = await mount(looks[k]); try { if (!same(await pixels(m), real[k])) bad.push(k); } finally { gone(m); } }
    } finally { await import('/src/engine/globe-flare.js?again=' + Date.now()); }   // the real module, back in its place
    eq(bad, [], 'designs that differ between the module and no module');
    const m = await mount(FLARE);
    try { const g = geo(m); ok(diffs(await pixels(m), real.plain, g, outside(g)) > 200, 'the real module did not come back'); } finally { gone(m); }
  },
  async 'no-bleed'() {
    const m = await mount(HEAVY);
    try {
      for (const ocean of ['solid', 'glass', 'clear']) for (const clear of [false, true]) {
        await set(m, { ocean: { mode: ocean }, globe: { backgroundTransparent: clear } });
        await noBleed(m, ocean + ' ocean' + (clear ? ', clear background' : ''));
      }
      await set(m, { atmosphere: { enabled: true, underGlow: true, gradient: true }, light: { enabled: true } });
      await noBleed(m, 'with Atmosphere and the sun on');
    } finally { gone(m); }
  },
  // A globe its box crops: the edge leaves the canvas, and then the center does too.
  async 'no-bleed-cropped'() {
    const cases = { 'edge off the canvas': { globe: { fit: 'cover', scale: 1.4, offsetX: 0.9 } }, 'center off the canvas': { container: { position: 'fixed', x: -60, y: 200 }, globe: { scale: 1.2 } } };
    for (const k in cases) {
      let m = null;
      const said = await errorsDuring(async () => { m = await mount(deep(deep(HEAVY, { ocean: { mode: 'clear' } }), cases[k])); });
      try {
        const g = geo(m);
        ok(k[0] === 'e' ? g.cx + g.R > g.W && g.cx < g.W : g.cx < 0 && g.cx + g.R > 0, k + ': the setup does not crop the globe that way: ' + JSON.stringify(g));
        await noBleed(m, k);
        eq(said, [], k + ': console errors');
        eq(m.globe.getStats().status, 'ready', k + ': status');
      } finally { gone(m); }
    }
  },
  // needs a device pixel ratio of 2 or more
  async 'no-bleed-dpr2'() {
    ok(devicePixelRatio >= 2, 'this check needs a device pixel ratio of 2 or more');
    const m = await mount(deep(deep(HEAVY, BARE), { flare: { underGlow: false } }), { maxDpr: 2 });
    try {
      eq(m.globe.getStats().dpr, 2, 'the globe\'s pixel ratio');
      await noBleed(m, 'at two device pixels a pixel');
      await hide(m);
      const p = await pixels(m), g = geo(m), bad = [];
      for (const deg of [0, 45, 90, 200, 315]) { const why = crisp(ray(p, g, deg, g.R - 6, g.R + 60), g.R); if (why) bad.push(deg + ' deg: ' + why); }
      eq(bad, [], 'the edge at two device pixels a pixel');
    } finally { gone(m); }
  },
  // Spec 5.4: on any line out from the center the brightest point is at the edge, and from there outward the glow
  // never rises, at every size, thickness, softness and intensity.
  async 'crisp-edge'() {
    for (const size of [400, 900]) {
      const m = await mount(deep(BARE, FLARE), null, size);
      try {
        await hide(m);
        const g = geo(m), bad = [];
        m.globe.update({ flare: { enabled: false } }); await wait(650);
        let top = 0; const off = await pixels(m);
        for (let i = 3; i < off.data.length; i += 4) top = Math.max(top, off.data[i]);
        eq(top, 0, size + ' px: without the flare this design should draw nothing');
        m.globe.update({ flare: { enabled: true } }); await wait(650);
        for (const thickness of [0.02, 0.3, 1]) for (const softness of [0, 1]) for (const intensity of [0.5, 1, 2]) {
          m.globe.update({ flare: { thickness: thickness, softness: softness, intensity: intensity } });
          const p = await pixels(m);
          for (const deg of [0, 45, 90, 200, 315]) {
            const why = crisp(ray(p, g, deg, g.R - 6, g.R * (1 + thickness) + 8), g.R);
            if (why) bad.push([size, thickness, softness, intensity, deg].join('/') + ': ' + why);
          }
        }
        eq(bad.slice(0, 6), [], bad.length + ' lines (size/thickness/softness/intensity/degrees) where the edge is not crisp');
      } finally { gone(m); }
    }
  },
  // Nothing is drawn past extent(), and nothing is cut off by the quad that extent() sizes.
  async 'within-extent'() {
    const m = await mount(deep(BARE, { flare: { enabled: true, motion: 'none', thickness: 0.1, intensity: 2 } }));
    try {
      await hide(m);
      for (const more of [{}, { underGlow: true }, { underGlow: false, thickness: 0.02 }]) {
        m.globe.update({ flare: more }); await wait(650);
        await withinExtent(m, JSON.stringify(more));
      }
    } finally { gone(m); }
  },
  // Gradient, under glow and Respect sun do what Atmosphere's do, outside the edge only.
  async 'look'() {
    const m = await mount(deep(BARE, { globe: { scale: 0.5, backgroundTransparent: false }, colors: { background: '#000000', flare: '#FF0000', flareInner: '#0000FF' }, flare: { enabled: true, motion: 'none', thickness: 0.3, softness: 1 } }));
    try {
      await hide(m);
      const g = geo(m), at = (p, dx, dy) => { const i = (Math.floor(g.cy + dy) * p.w + Math.floor(g.cx + dx)) * 4; return [p.data[i], p.data[i + 1], p.data[i + 2], p.data[i + 3]]; };
      let p = await pixels(m), c = at(p, 0, -g.R - 3);
      ok(c[0] > 60 && c[2] < 20, 'gradient off: the edge should be the flare color: ' + c);
      await set(m, { flare: { gradient: true } });
      p = await pixels(m); c = at(p, 0, -g.R - 3);
      ok(c[2] > 60 && c[2] > c[0] * 2, 'gradient on: the edge should be the inner color: ' + c);
      c = at(p, 0, -g.R - g.R * 0.13);                              // past 0.35 of the thickness the inner color is gone
      ok(c[0] > 20 && c[0] > c[2] * 2, 'gradient on: further out should be the flare color: ' + c);

      await set(m, { flare: { gradient: false }, globe: { backgroundTransparent: true } });
      const below = q => { let n = 0; each(q, g, (d, i, x, y) => { if (d > g.R * 1.5 && d < g.R * 1.65 && y > g.cy && Math.abs(x - g.cx) < g.R * 0.3 && q.data[i + 3] > 0) n++; }); return n; };
      const plain = await pixels(m);
      eq(below(plain), 0, 'without the under glow nothing is lit well below the globe');
      await set(m, { flare: { underGlow: true } });
      const under = await pixels(m);
      ok(below(under) > 50, 'the under glow should light the space below the globe: ' + below(under));
      eq(diffs(plain, under, g, inside(g)), 0, 'pixels inside the globe that the under glow changed');

      await set(m, { flare: { underGlow: false }, light: { enabled: true, mode: 'manual', azimuth: 90, elevation: 0 } });
      p = await pixels(m);
      // 4.5 px outside the edge on either side: the pixel at +4 and the pixel at -5
      const right = at(p, g.R + 4, 0)[3], left = at(p, -g.R - 5, 0)[3];
      ok(right > left + 40, 'Respect sun: the side the sun is on should be brighter: right ' + right + ', left ' + left);
      await set(m, { flare: { respectSun: false } });
      p = await pixels(m);
      ok(Math.abs(at(p, g.R + 4, 0)[3] - at(p, -g.R - 5, 0)[3]) <= 2, 'Respect sun off: both sides the same: ' + at(p, g.R + 4, 0)[3] + ' vs ' + at(p, -g.R - 5, 0)[3]);
    } finally { gone(m); }
  },
  // Switching the flare on or off eases it over 0.45 s.
  async 'eases-in'() {
    moving();
    const m = await mount(deep(BARE, { flare: { enabled: false, motion: 'none' } }));
    try {
      await hide(m);
      const s = m.ctx.state(), spot = [Math.floor(s.cx), Math.floor(s.cy + s.R + 4)];
      const watch = async on => { m.log.alpha = []; m.log.watch = spot; m.globe.update({ flare: { enabled: on } }); await wait(900); m.log.watch = null; return m.log.alpha; };
      const up = await watch(true);
      ok(new Set(up).size >= 5 && up.every((v, i) => !i || v >= up[i - 1]) && up[up.length - 1] > 100, 'the flare did not ease in: ' + up.join());
      const down = await watch(false);
      ok(new Set(down).size >= 5 && down.every((v, i) => !i || v <= down[i - 1]) && down[down.length - 1] === 0, 'the flare did not ease out: ' + down.join());
    } finally { gone(m); }
  },
  // needs reduced motion emulated: the flare is there, or gone, in one frame
  async 'eases-in-still'() {
    ok(still(), 'this check needs reduced motion emulated');
    const m = await mount(deep(BARE, { flare: { enabled: false, motion: 'none' } }));
    try {
      await hide(m);
      const s = m.ctx.state();
      m.log.alpha = []; m.log.watch = [Math.floor(s.cx), Math.floor(s.cy + s.R + 4)];
      m.globe.update({ flare: { enabled: true } }); await wait(400);
      const up = m.log.alpha.slice(); m.log.alpha = [];
      m.globe.update({ flare: { enabled: false } }); await wait(400);
      ok(up.length > 0 && up[0] > 100 && new Set(up).size === 1, 'on: ' + up.join());
      ok(m.log.alpha.length > 0 && m.log.alpha.every(v => v === 0), 'off: ' + m.log.alpha.join());
    } finally { gone(m); }
  },
  // The browser takes the graphics context away and gives it back: the flare is there again, as it was.
  async 'restore'() {
    const m = await mount(deep(FLARE, { flare: { gradient: true, underGlow: true } }));
    try {
      const before = await pixels(m), g = geo(m), ext = m.ctx.gl.getExtension('WEBGL_lose_context');
      ok(!!ext, 'this browser cannot lose a context on request');
      const said = await errorsDuring(async () => {
        ext.loseContext(); await wait(200);
        eq(m.globe.getStats().status, 'error', 'status while lost');
        ext.restoreContext();
        await until(() => m.globe.getStats().status === 'ready', 6000, 'the globe to come back');
      });
      eq(said.filter(x => x.indexOf('flare') >= 0), [], 'what the flare said');
      await settle(m, 900);
      eq(diffs(await pixels(m), before, g, outside(g)), 0, 'pixels outside the edge that differ after the restore');
    } finally { gone(m); }
  },
  // A flare whose shader does not build: one message, and the globe draws as if it had no flare.
  async 'shader-failure'() {
    const plain = await mount({});
    let off = null;
    try { off = await pixels(plain); } finally { gone(plain); }
    let m = null, said = [];
    breakShader = true;
    try { said = await errorsDuring(async () => { m = await mount(FLARE); await pixels(m); m.globe.update({ flare: { intensity: 1.5 } }); await pixels(m); }); }
    finally { breakShader = false; }
    try {
      eq(m.globe.getStats().status, 'ready', 'status');
      eq(said.length, 1, 'console errors: ' + JSON.stringify(said).slice(0, 400));
      ok(said[0].indexOf('Globe module "flare" could not build its shader, so this globe goes without its flare:') === 0, 'what was said: ' + said[0].slice(0, 200));
      ok(same(await pixels(m), off), 'a globe whose flare shader is broken should draw as one without a flare');
    } finally { gone(m); }
    const back = await mount(FLARE);
    try { const g = geo(back); ok(diffs(await pixels(back), off, g, outside(g)) > 200, 'the next globe has no flare either'); } finally { gone(back); }
  },
  // A canvas the page lent: it keeps its graphics context when the globe is destroyed, so the module must clean up.
  async 'lent-canvas'() {
    const el = box(), canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    el.append(canvas);
    let m = null;
    try {
      const said = await errorsDuring(async () => {
        m = await mount(FLARE, null, 0, canvas);
        const gl = m.ctx.gl, program = m.log.program;
        ok(gl.isProgram(program), 'the probe did not see the flare\'s program');
        m.globe.destroy();
        ok(!gl.isContextLost(), 'a lent canvas should keep its context');
        ok(!gl.isProgram(program), 'destroy() left the flare\'s program behind');
        m = await mount(FLARE, null, 0, canvas);
        eq(m.ctx.gl.getError(), 0, 'GL error on the second globe');
        const g = geo(m), on = await pixels(m);
        await set(m, { flare: { enabled: false } });
        ok(diffs(on, await pixels(m), g, outside(g)) > 200, 'the second globe on the canvas has no flare');
      });
      eq(said, [], 'console errors');
    } finally { if (m) { m.globe.destroy(); ctxs.delete(el); logs.delete(el); } el.remove(); }
  }
};

/* ---- motion ---- */
// Holds the motion clock at t seconds (and the weights at 1); undefined lets it run again.
const pin = async (m, t) => { m.ctx.override('flareClock', t); await frames(3); };
// A globe with Preview on never comes to rest: started, given time for its land, and emptied of everything but the flare.
async function running(flare, more) {
  const m = await start(deep(deep(BARE, { globe: { preview: true }, flare: Object.assign({ enabled: true, strength: 1 }, flare) }), more || {}));
  try { await wait(1300); await hide(m); } catch (e) { gone(m); throw e; }
  return m;
}
// How many pixels outside the edge change in some milliseconds.
const changes = async (m, ms) => { const g = geo(m), p = await pixels(m); await wait(ms || 300); return diffs(p, await pixels(m), g, outside(g)); };
// The flare's own uniform, read back from its program.
const uniform = (m, name) => { const gl = m.ctx.gl, v = gl.getUniform(m.log.program, gl.getUniformLocation(m.log.program, name)); return typeof v === 'number' ? v : Array.from(v); };
// Zero bleed while moving: each motion at each clock time, over a clear ocean and a solid one.
async function bleedAt(motions, clocks, more) {
  moving();
  const m = await mount(deep(HEAVY, { flare: Object.assign({ strength: 1 }, more) }));
  try {
    const g = geo(m), bad = [];
    for (const ocean of ['clear', 'solid']) {
      await set(m, { ocean: { mode: ocean }, flare: { enabled: false } });
      const off = await pixels(m);
      await set(m, { flare: { enabled: true } });
      for (const motion of motions) for (const t of clocks) {
        m.globe.update({ flare: { motion: motion } });
        await pin(m, t);
        const on = await pixels(m), n = diffs(on, off, g, inside(g));
        if (n) bad.push(motion + ' at ' + t + ' s, ' + ocean + ' ocean: ' + n + ' px');
        if (diffs(on, off, g, outside(g)) < 100) bad.push(motion + ' at ' + t + ' s: nothing drawn outside');
      }
      await pin(m, undefined);
    }
    eq(bad, [], 'pixels inside the globe that a moving flare changed');
  } finally { gone(m); }
}
// With Preview on a motion moves; with it off the flare comes to rest and the engine stops drawing.
async function movesAndRests(motions, plain) {
  moving();
  for (const motion of motions) {
    const m = await running({ motion: motion });
    try {
      const n = await changes(m);
      ok(n > 50, motion + ': nothing moves with Preview on (' + n + ' px changed)');
      m.globe.update({ globe: { preview: false } });
      // the flare's weight eases to 0 in half a second; the globe's own turning takes about 2.5 s to wind down, with
      // or without a flare, and the engine draws until it has
      await wait(3200);
      await settle(m);
      const calls = m.log.under;
      await wait(400);
      eq(m.log.under, calls, motion + ': the engine keeps drawing a flare at rest');
      if (plain) {                                                   // a motion with no structure of its own rests as the plain glow
        const rest = await pixels(m);
        await set(m, { flare: { motion: 'none' } });
        ok(same(rest, await pixels(m)), motion + ': at rest it should be the still glow');
      }
    } finally { gone(m); }
  }
}
const MOVERS = ['flicker', 'breathe', 'pulse'];
Object.assign(checks, {
  async 'no-bleed-motions'() { await bleedAt(MOVERS, [0, 0.37, 2.1, 7.9]); },
  async 'moves-and-rests'() { await movesAndRests(MOVERS, true); },
  // Strength 0 is the still pose even with Preview on, and a held clock is a held picture.
  async 'strength-and-clock'() {
    moving();
    for (const motion of MOVERS) {
      const m = await running({ motion: motion, strength: 0 });
      try {
        eq(await changes(m), 0, motion + ': pixels that change at strength 0');
        m.globe.update({ flare: { strength: 1, detail: 1 } });
        await pin(m, 3.3);
        const a = await pixels(m), g = geo(m);
        eq(await changes(m), 0, motion + ': pixels that change while the clock is held');
        await pin(m, 4.4);
        ok(diffs(a, await pixels(m), g, outside(g)) > 50, motion + ': two clock times should be two pictures');
        await pin(m, 3.3);
        ok(same(a, await pixels(m)), motion + ': the same clock time should be the same picture');
      } finally { gone(m); }
    }
  },
  // needs reduced motion emulated: nothing moves, and a held clock is ignored
  async 'moves-still'() {
    ok(still(), 'this check needs reduced motion emulated');
    for (const motion of MOVERS.concat(['solar', 'aurora', 'wind'])) {
      const m = await running({ motion: motion });
      try {
        const a = await pixels(m);
        eq(await changes(m, 500), 0, motion + ': pixels that change under reduced motion');
        await pin(m, 5);
        ok(same(a, await pixels(m)), motion + ': a held clock changed the still pose');
        await set(m, { flare: { motion: 'none' } });
        // Flicker, Breathe and Pulse rings have no structure of their own: held still they are the Still glow. Solar
        // flare, Aurora and Solar wind keep theirs (rays, curtains, tail), the same picture every time (spec 5.5).
        const plain = same(a, await pixels(m));
        if (MOVERS.indexOf(motion) >= 0) ok(plain, motion + ': under reduced motion it should be the still glow');
        else {
          ok(!plain, motion + ': under reduced motion it lost its structure and is the plain glow');
          await set(m, { flare: { motion: motion } });
          ok(same(a, await pixels(m)), motion + ': its still pose is not the same picture the second time');
        }
      } finally { gone(m); }
    }
  },
  // Two globes on one page, each with its own motion; destroying one leaves the other running.
  async 'two-globes'() {
    moving();
    const a = await running({ motion: 'flicker' }), b = await running({ motion: 'pulse' });
    try {
      b.el.style.left = '420px';
      ok(await changes(a) > 50 && await changes(b) > 50, 'both globes should move');
      eq([uniform(a, 'uMot')[0], uniform(b, 'uMot')[0]], [1, 6], 'each globe\'s own motion');
      const said = await errorsDuring(async () => { gone(a); await wait(200); ok(await changes(b) > 50, 'the second globe stopped when the first was destroyed'); });
      eq(said, [], 'console errors');
      eq(b.globe.getStats().status, 'ready', 'status of the second');
    } finally { gone(a); gone(b); }
  },
  // A tab left open for days: the picture is whole and still changes.
  async 'long-clock'() {
    moving();
    for (const motion of ['flicker', 'pulse']) {
      const m = await mount(deep(BARE, { flare: { enabled: true, motion: motion, strength: 1, detail: 1 } }));
      try {
        await hide(m);
        const g = geo(m);
        await pin(m, 1e6);
        const a = await pixels(m);
        await pin(m, 1e6 + 0.5);
        let lit = 0;
        each(a, g, (d, i) => { if (d > g.R + 1 && a.data[i + 3] > 8) lit++; });
        ok(lit > 500, motion + ': no flare at a clock of a million seconds (' + lit + ' px)');
        ok(diffs(a, await pixels(m), g, outside(g)) > 50, motion + ': the picture no longer changes at a clock of a million seconds');
      } finally { gone(m); }
    }
  },
  async 'restore-moving'() {
    moving();
    const m = await mount(deep(BARE, { flare: { enabled: true, motion: 'pulse', strength: 1, detail: 1 } }));
    try {
      await hide(m);
      await pin(m, 1.3);
      const before = await pixels(m), g = geo(m), ext = m.ctx.gl.getExtension('WEBGL_lose_context');
      ok(!!ext, 'this browser cannot lose a context on request');
      await errorsDuring(async () => {
        ext.loseContext(); await wait(200);
        ext.restoreContext();
        await until(() => m.globe.getStats().status === 'ready', 6000, 'the globe to come back');
      });
      await wait(1200); await hide(m);
      eq(diffs(await pixels(m), before, g, outside(g)), 0, 'pixels outside the edge that differ after the restore');
    } finally { gone(m); }
  },
  // A flare keyframe eases the intensity: gone at 0, the design at the end.
  async 'keyframe-fades'() {
    moving();
    const design = deep(BARE, { flare: { enabled: true, motion: 'none', intensity: 1.2 } });
    const ref = await mount(design);
    let want = null;
    try { await hide(ref); want = await pixels(ref); } finally { gone(ref); }
    const m = await mount(deep(design, { timeline: { enabled: true, keyframes: [{ type: 'flare', at: 0, dur: 2, ease: 'linear', from: { intensity: 0 }, to: { intensity: 'design' } }] } }), { timeline: 'manual' });
    try {
      await hide(m);
      const lit = async t => { m.globe.timeline.seek(t); await frames(3); const p = await pixels(m); let n = 0; for (let i = 3; i < p.data.length; i += 4) n += p.data[i]; return [n, p]; };
      const a = await lit(0), b = await lit(1), c = await lit(2);
      eq(a[0], 0, 'light at the start of the keyframe');
      ok(b[0] > c[0] * 0.2 && b[0] < c[0] * 0.8, 'halfway the flare should be partly there: ' + b[0] + ' of ' + c[0]);
      ok(same(c[1], want), 'at the end of the keyframe the frame should be the design\'s');
    } finally { gone(m); }
  }
});

/* ---- solar flare ---- */
// A thin, even corona, so an eruption stands alone above it.
const SOLAR = { motion: 'solar', strength: 1, detail: 0, eruptions: 1, eruptionSize: 1, thickness: 0.1 };
const ERUPT = { seed: 1, eruptions: 1, eruptionSize: 1 };              // what events() reads, as the checks set it
const apart = (a, b) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
// A clock time at which an eruption of one kind (0 a jet, 1 a loop) is in flight, large, at about 0.4 of its life, with
// no other within 1.2 radians of it. take(e, clock): one more thing to ask of it. Gives { clock, e }.
function eruptionAt(kind, sun, take) {
  const ev = G().flare.util.events;
  for (let t = 1; t < 1800; t += 0.05) {
    const all = ev(ERUPT, t, sun || null), e = all.find(v => v.kind === kind && v.size >= 0.4 && Math.abs(v.age - 0.4) < 0.03);
    if (e && all.every(v => v === e || apart(v.angle, e.angle) > 1.2) && (!take || take(e, t))) return { clock: t, e: e };
  }
  throw new Error('no ' + (kind ? 'loop' : 'jet') + ' like that in half an hour of eruptions');
}
// The brightest alpha at each height above the edge, within a quarter of a radian of an eruption's own line (a jet
// may lean), for heights between two given in eruption sizes, a pixel apart.
function heights(p, g, e, from, to) {
  const out = [];
  for (let d = g.R * (1 + from * e.size); d <= g.R * (1 + to * e.size); d++) {
    let top = 0;
    for (let a = e.angle - 0.25; a <= e.angle + 0.25; a += 0.6 / d) {
      const x = Math.floor(g.cx + Math.sin(a) * d), y = Math.floor(g.cy - Math.cos(a) * d);
      if (x >= 0 && y >= 0 && x < p.w && y < p.h) top = Math.max(top, p.data[(y * p.w + x) * 4 + 3]);
    }
    out.push(top);
  }
  return out;
}
const along = (p, g, e, from, to) => Math.max(...heights(p, g, e, from, to));
const dimmest = (p, g, e, from, to) => Math.min(...heights(p, g, e, from, to));
const solarClocks = () => [eruptionAt(0).clock, eruptionAt(1).clock, 3.3, 41.7];
Object.assign(checks, {
  // At rest the corona stands still: even when strength and rays are 0, patched by strength, rayed by detail, and
  // without an eruption however many are asked for.
  async 'solar-still'() {
    moving();
    const T = 0.3, m = await mount(deep(BARE, { flare: { enabled: true, motion: 'none', intensity: 2, softness: 1, thickness: T, strength: 0, detail: 0, eruptions: 1, eruptionSize: 1 } }));
    try {
      await hide(m);
      const g = geo(m), plain = await pixels(m);
      // how much the alpha varies round a circle half a thickness above the edge, against the plain glow's there
      const spread = async () => {
        const p = await pixels(m);
        let lo = 99, hi = 0;
        each(p, g, (d, i) => { if (d < g.R * (1 + 0.45 * T) || d > g.R * (1 + 0.55 * T)) return; const r = p.data[i + 3] / plain.data[i + 3]; if (r < lo) lo = r; if (r > hi) hi = r; });
        return (hi - lo) / hi;
      };
      await set(m, { flare: { motion: 'solar' } });
      const even = await spread();
      ok(even < 0.03, 'with strength and rays at 0 the corona should be even: it varies by ' + (even * 100).toFixed(1) + '%');
      ok(diffs(await pixels(m), plain, g, outside(g)) === 0, 'at rest there should be no eruption, and with strength and rays at 0 the still pose is the plain glow');
      await set(m, { flare: { detail: 1 } });
      const rays = await spread();
      ok(rays >= 0.15, 'with rays at 1 the corona should vary by 15% or more: ' + (rays * 100).toFixed(1) + '%');
      await set(m, { flare: { detail: 0, strength: 1 } });
      const patches = await spread();
      ok(patches >= 0.1, 'strength should give the corona patches: it varies by ' + (patches * 100).toFixed(1) + '%');
      m.globe.update({ globe: { preview: true } });
      await wait(1300);
      ok(await changes(m) > 50, 'with Preview on the corona should stream');
    } finally { gone(m); }
  },
  // A jet is a tongue with light all the way up it; a loop is an arch, hollow beneath its top. With eruptions at 0
  // there is neither.
  async 'solar-erupts'() {
    moving();
    const m = await mount(deep(BARE, { globe: { scale: 0.5 }, flare: Object.assign({ enabled: true }, SOLAR) }));
    try {
      await hide(m);
      const g = geo(m);
      for (const kind of [0, 1]) {
        const at = eruptionAt(kind), e = at.e, name = (kind ? 'loop' : 'jet') + ' at ' + at.clock.toFixed(2) + ' s';
        await pin(m, at.clock);
        const p = await pixels(m), top = along(p, g, e, 0.5, 1.3);
        ok(top > 40, name + ': no light along its line (brightest alpha ' + top + ')');
        if (kind) ok(along(p, g, e, 0.3, 0.45) < top * 0.3, name + ': an arch should be hollow beneath its top: ' + along(p, g, e, 0.3, 0.45) + ' against ' + top);
        else ok(dimmest(p, g, e, 0.3, 0.6) > 10, name + ': a tongue should be lit all the way up: dimmest alpha ' + dimmest(p, g, e, 0.3, 0.6));
        m.globe.update({ flare: { eruptions: 0 } }); await frames(3);
        eq(along(await pixels(m), g, e, 0.5, 1.3), 0, name + ': light along its line with eruptions at 0');
        m.globe.update({ flare: { eruptions: 1 } }); await frames(3);
      }
    } finally { gone(m); }
  },
  async 'solar-no-bleed'() { await bleedAt(['solar'], solarClocks(), { detail: 1, eruptions: 1, eruptionSize: 1 }); },
  async 'solar-extent'() {
    moving();
    const m = await mount(deep(BARE, { globe: { scale: 0.4 }, flare: { enabled: true, motion: 'solar', intensity: 2, softness: 1, thickness: 0.3, strength: 1, detail: 1, eruptions: 1, eruptionSize: 1 } }));
    try {
      await hide(m);
      for (const t of solarClocks()) { await pin(m, t); await withinExtent(m, 'solar at ' + t.toFixed(2) + ' s'); }
      m.globe.update({ flare: { detail: 0, thickness: 0.05 } });
      for (const t of solarClocks()) { await pin(m, t); await withinExtent(m, 'thin, no rays, at ' + t.toFixed(2) + ' s'); }
    } finally { gone(m); }
  },
  // With the sun at the right and Respect sun on, more eruptions start on the right, and the module draws them there.
  async 'solar-sun'() {
    moving();
    const m = await mount(deep(BARE, { globe: { scale: 0.5 }, light: { enabled: true, mode: 'manual', azimuth: 90, elevation: 0 }, flare: Object.assign({ enabled: true, respectSun: true }, SOLAR) }));
    try {
      await hide(m);
      const g = geo(m), sun = m.ctx.state().sunView, ev = G().flare.util.events, seen = new Set();
      ok(sun[0] > 0.5, 'the sun should be at the right: ' + Array.from(sun));
      let right = 0, left = 0;
      for (let t = 0; t < 60; t += 0.25) for (const e of ev(ERUPT, t, sun)) if (!seen.has(e.id)) { seen.add(e.id); if (Math.sin(e.angle) > 0) right++; else left++; }
      ok(seen.size >= 20 && right > left * 1.5, 'eruptions that start on the right and on the left in 60 s: ' + right + ' and ' + left);
      // an eruption that the sun moved: lit where it is with the sun, dark where it would be without
      const twin = (e, t) => ev(ERUPT, t, null).find(v => v.id === e.id);
      const at = eruptionAt(0, sun, (e, t) => Math.sin(e.angle) > 0.5 && apart(twin(e, t).angle, e.angle) > 1 && ev(ERUPT, t, sun).every(v => apart(v.angle, twin(e, t).angle) > 0.6));
      await pin(m, at.clock);
      const p = await pixels(m), there = along(p, g, at.e, 0.5, 1.3), not = along(p, g, twin(at.e, at.clock), 0.5, 1.3);
      ok(there > 40 && not === 0, 'the module should draw the eruption on the sun\'s side: alpha ' + there + ' there, ' + not + ' where it would be without a sun');
    } finally { gone(m); }
  }
});

/* ---- aurora and solar wind ---- */
// Alpha round a circle some way above the edge (in radii), 720 samples, from the top, clockwise; with their places.
function circle(p, g, above) {
  const out = [], d = g.R * (1 + above);
  for (let i = 0; i < 720; i++) { const a = i * Math.PI / 360, x = Math.floor(g.cx + Math.sin(a) * d), y = Math.floor(g.cy - Math.cos(a) * d); out.push({ a: x >= 0 && y >= 0 && x < p.w && y < p.h ? p.data[(y * p.w + x) * 4 + 3] : 0, x: x, y: y }); }
  return out;
}
// How many separate peaks a ring of numbers has: places that are the highest for 3 degrees either side and stand 10 or
// more above the lowest within 7.5 degrees (after a little smoothing).
function peaks(ring) {
  const n = ring.length, at = i => ring[((i % n) + n) % n].a, v = ring.map((_, i) => (at(i - 2) + at(i - 1) + at(i) + at(i + 1) + at(i + 2)) / 5), sm = i => v[((i % n) + n) % n];
  let count = 0;
  for (let i = 0; i < n; i++) {
    let top = true, low = sm(i);
    for (let j = 1; j <= 15; j++) { if (j <= 6 && (sm(i - j) >= sm(i) || sm(i + j) > sm(i))) top = false; low = Math.min(low, sm(i - j), sm(i + j)); }
    if (top && sm(i) - low >= 10) count++;
  }
  return count;
}
// The brightest alpha in a small square around a point given from the globe's center, in radii (x right, y up).
function near(p, g, x, y) {
  let top = 0;
  for (let dy = -12; dy <= 12; dy += 2) for (let dx = -12; dx <= 12; dx += 2) {
    const px = Math.floor(g.cx + x * g.R + dx), py = Math.floor(g.cy - y * g.R + dy);
    if (px >= 0 && py >= 0 && px < p.w && py < p.h) top = Math.max(top, p.data[(py * p.w + px) * 4 + 3]);
  }
  return top;
}
Object.assign(checks, {
  // An aurora shifts between the two flare colors along the ring, gradient or no gradient.
  async 'aurora-colors'() {
    moving();
    const m = await mount(deep(BARE, { colors: { flare: '#00FF00', flareInner: '#FF00FF' }, flare: { enabled: true, motion: 'aurora', gradient: false, softness: 1, intensity: 2 } }));
    try {
      await hide(m);
      const g = geo(m);
      const count = async () => {
        const p = await pixels(m);
        let green = 0, magenta = 0;
        each(p, g, (d, i) => { if (d < g.R + 2 || p.data[i + 3] < 60) return; const r = p.data[i], gr = p.data[i + 1], b = p.data[i + 2]; if (gr > 2 * Math.max(r, b)) green++; else if (r > 2 * gr && b > 2 * gr) magenta++; });
        return [green, magenta];
      };
      const aurora = await count();
      ok(aurora[0] > 100 && aurora[1] > 100, 'an aurora should have stretches of the flare color and of the inner color: ' + aurora);
      await set(m, { flare: { motion: 'none' } });
      const plain = await count();
      ok(plain[0] > 100 && plain[1] === 0, 'the plain glow with no gradient should have none of the inner color: ' + plain);
    } finally { gone(m); }
  },
  async 'aurora-curtains'() {
    moving();
    const T = 0.3, m = await mount(deep(BARE, { flare: { enabled: true, motion: 'aurora', softness: 1, thickness: T, detail: 1 } }));
    try {
      await hide(m);
      const g = geo(m), many = peaks(circle(await pixels(m), g, 0.8 * T));
      await set(m, { flare: { detail: 0 } });
      const few = peaks(circle(await pixels(m), g, 0.8 * T));
      ok(many >= 6 && few < many, 'curtains round the ring at detail 1 and at detail 0: ' + many + ' and ' + few);
    } finally { gone(m); }
  },
  // The tail is downwind: where the angle says, or away from the sun when the flare respects one.
  async 'wind-direction'() {
    moving();
    const T = 0.3, m = await mount(deep(BARE, { globe: { scale: 0.5 }, flare: { enabled: true, motion: 'wind', thickness: T, angle: 90, respectSun: true } }));
    try {
      await hide(m);
      const g = geo(m), sides = async () => { const p = await pixels(m); return [near(p, g, -1 - 1.5 * T, 0), near(p, g, 1 + 1.5 * T, 0)]; };
      let v = await sides();
      ok(v[0] === 0 && v[1] > 20, 'angle 90: the tail should be on the right: alpha left and right ' + v);
      await set(m, { flare: { angle: 270 } });
      v = await sides();
      ok(v[0] > 20 && v[1] === 0, 'angle 270: the tail should be on the left: ' + v);
      for (const angle of [270, 90, 0]) {
        await set(m, { flare: { angle: angle }, light: { enabled: true, mode: 'manual', azimuth: 90, elevation: 0 } });
        ok(m.ctx.state().sunView[0] > 0.5, 'the sun should be at the right');
        v = await sides();
        ok(v[0] > 20 && v[1] === 0, 'sun at the right, angle ' + angle + ': the tail should be on the left, and lit: ' + v);
      }
      await set(m, { flare: { respectSun: false, angle: 90 } });
      v = await sides();
      ok(v[0] === 0 && v[1] > 20, 'Respect sun off: the angle decides again: ' + v);
    } finally { gone(m); }
  },
  async 'no-bleed-aurora-wind'() { await bleedAt(['aurora', 'wind'], [0, 0.37, 2.1, 7.9], { detail: 1 }); },
  async 'within-extent-aurora-wind'() {
    moving();
    for (const motion of ['aurora', 'wind']) {
      const m = await mount(deep(BARE, { globe: { scale: 0.4 }, flare: { enabled: true, motion: motion, intensity: 2, softness: 1, thickness: 0.3, strength: 1, detail: 1 } }));
      try {
        await hide(m);
        for (const t of [0, 0.37, 2.1, 7.9]) { await pin(m, t); await withinExtent(m, motion + ' at ' + t + ' s'); }
        m.globe.update({ flare: { detail: 0, thickness: 0.05 } });
        await pin(m, 2.1); await withinExtent(m, motion + ', thin, detail 0');
      } finally { gone(m); }
    }
  },
  async 'moves-and-rests-aurora-wind'() { await movesAndRests(['aurora', 'wind'], false); },
  // A change of motion fades the old one's shapes out and the new one's in: no curtain goes in one frame.
  async 'switch-fades'() {
    moving();
    const T = 0.3, m = await mount(deep(BARE, { globe: { scale: 0.5 }, flare: { enabled: true, motion: 'aurora', softness: 1, intensity: 2, thickness: T, detail: 1 } }));
    try {
      await hide(m);
      const g = geo(m), top = circle(await pixels(m), g, 1.2 * T).reduce((a, v) => (v.a > a.a ? v : a));
      ok(top.a > 40, 'no curtain to watch (brightest alpha ' + top.a + ')');
      m.log.alpha = []; m.log.watch = [top.x, g.H - 1 - top.y];
      m.globe.update({ flare: { motion: 'none' } });
      await wait(800);
      m.log.watch = null;
      const seen = m.log.alpha;
      ok(new Set(seen).size >= 5 && seen.every((v, i) => !i || v <= seen[i - 1]) && seen[seen.length - 1] === 0, 'the curtain should fade out over several frames: ' + seen.join());
      eq(m.globe.getConfig().flare.motion, 'none', 'the motion');
    } finally { gone(m); }
  },
  // The ring closes: straight below the globe, where the angle round it wraps, the picture has no step. Rows of
  // pixels are compared three pixels apart across that line and beside it; a seam is a step far larger than its neighbors.
  // Fine streaks along the radius (the Solar flare's corona) make a few such steps in any column near the bottom, the
  // line or not: over 60 clock times the line had 0.75 such rows on average and the columns 10 pixels away 0.4 to 0.6.
  // So the line is held against the columns 15 pixels to each side, and a seam is many more rows than they have.
  async 'no-seam'() {
    moving();
    const bad = [];
    for (const motion of G().flare.MOTIONS) for (const detail of [0, 0.5, 0.8, 1]) {
      const m = await mount(deep(BARE, { globe: { scale: 0.5 }, flare: { enabled: true, motion: motion, intensity: 2, softness: 1, thickness: 0.5, strength: 1, detail: detail, eruptions: 0 } }));
      try {
        await hide(m);
        for (const t of [0.4, 33.3]) {
          await pin(m, t);
          const p = await pixels(m), g = geo(m), at = (dx, y) => p.data[(y * p.w + Math.floor(g.cx + dx)) * 4 + 3];
          const rows = off => {
            let steps = 0;
            for (let y = Math.ceil(g.cy + g.R + 3); y < p.h - 2; y++) {
              const across = Math.abs(at(off - 1.5, y) - at(off + 1.5, y)), beside = Math.max(Math.abs(at(off - 4.5, y) - at(off - 1.5, y)), Math.abs(at(off + 1.5, y) - at(off + 4.5, y)));
              if (across > 3 * beside + 8) steps++;
            }
            return steps;
          };
          const steps = rows(0), usual = Math.max(rows(-15), rows(15));
          if (steps > usual + 5) bad.push(motion + ', detail ' + detail + ', at ' + t + ' s: ' + steps + ' rows, against ' + usual + ' beside the line');
        }
      } finally { gone(m); }
    }
    eq(bad, [], 'a seam straight below the globe');
  },
  // The wind's streaks are soft: down a column across the tail no single row stands apart from the rows above and
  // below it (a hairline where the noise's cells meet).
  async 'wind-no-hairline'() {
    moving();
    const bad = [];
    for (const size of [400, 640, 1000]) {
      const m = await mount(deep(BARE, { globe: { scale: 0.5 }, flare: { enabled: true, motion: 'wind', angle: 90, intensity: 2 } }), null, size);
      try {
        await hide(m);
        await pin(m, 0.4);
        const p = await pixels(m), g = geo(m);
        for (const out of [0.7, 0.8, 0.95, 1.05, 1.3]) {
          const x = Math.floor(g.cx + out * g.R), at = y => p.data[(y * p.w + x) * 4 + 3];
          for (let y = Math.ceil(g.cy - g.R); y < g.cy + g.R; y++) {
            if (Math.hypot(x + 0.5 - g.cx, y + 0.5 - g.cy) < g.R + 3) continue;   // the globe's own edge is a step, and not this check's business
            const a = at(y) - at(y - 1), b = at(y) - at(y + 1);
            if (a * b > 0 && Math.min(Math.abs(a), Math.abs(b)) > 10) bad.push(size + ' px, column at ' + out + ' radii, row ' + y + ': ' + [at(y - 1), at(y), at(y + 1)]);
          }
        }
      } finally { gone(m); }
    }
    eq(bad.slice(0, 6), [], 'rows that stand apart from both neighbors');
  },
  // Every motion draws, with the globe ready and nothing said on the console.
  async 'compiles-all'() {
    for (const motion of G().flare.MOTIONS) {
      let m = null;
      const said = await errorsDuring(async () => { m = await mount(deep(BARE, { flare: { enabled: true, motion: motion } })); });
      try {
        eq([motion, m.globe.getStats().status, said], [motion, 'ready', []], 'motion, status and console errors');
        await hide(m);
        const p = await pixels(m), g = geo(m);
        let lit = 0;
        each(p, g, (d, i) => { if (d > g.R + 1 && p.data[i + 3] > 8) lit++; });
        ok(lit > 500, motion + ': nothing drawn outside the edge');
      } finally { gone(m); }
    }
  }
});

/* ---- the designer's section ---- */
const $ = id => document.getElementById(id);
const conf = () => D().config;
const shown = el => !!el && !el.closest('[hidden]') && el.getClientRects().length > 0;
const sections = () => [...document.querySelectorAll('#panel-body > details.sec')];
const titleOf = sec => sec.querySelector('summary > span').textContent;
const sectionOf = title => sections().find(x => titleOf(x) === title);
const flareSec = () => sectionOf('Atmospheric Flare');
const allRows = sec => [...sec.querySelectorAll('.row')];
const labelOf = row => { const l = row.querySelector('.lbl'); return l ? l.textContent : row.textContent.trim(); };
// What the flare's section shows, top to bottom: each row's label, or a note's text.
const flareRows = () => allRows(flareSec()).filter(shown).map(labelOf);
const flareRow = label => allRows(flareSec()).find(r => labelOf(r) === label);
const put = async patch => { D().apply(patch); await frames(3); };
// The designer back on its default design, with the flare's section and the timeline drawer open.
async function fresh() {
  $('btn-reset').click();
  for (const t of document.querySelectorAll('#toasts .toast')) t.remove();
  if (!shown($('tl'))) $('tl-toggle').click();
  if ($('tl').classList.contains('is-collapsed')) $('tl-collapse').click();
  await wait(450); await frames(2);
  ok(!!flareSec(), 'the panel has no section "Atmospheric Flare"');
  flareSec().open = true;
  await frames(2);
}
const HEAD = ['Flare', 'Flare color', 'Gradient', 'Intensity', 'Thickness', 'Softness', 'Under glow', 'Respect sun', 'Motion'];
const NOTE = {
  air: 'Atmosphere also shades inside the globe\'s edge. For a clean center with this ocean, switch Atmosphere off.',
  sun: 'Respect sun shows once the sun is on, under Light.',
  wind: 'The wind blows away from the sun.',
  preview: 'The flare moves while Preview is on, or while the pointer is over the globe.'
};
Object.assign(checks, {
  async 'panel-section'() {
    await fresh();
    const names = sections().map(titleOf), chip = () => flareSec().querySelector('.sec-state');
    eq(names[names.indexOf('Atmosphere') + 1], 'Atmospheric Flare', 'the section after Atmosphere');
    eq([chip().textContent, chip().classList.contains('is-on')], ['Off', false], 'the chip with the flare off');
    eq(flareRows(), ['Flare'], 'rows with the flare off');
    await put({ flare: { enabled: true } });
    eq([chip().textContent, chip().classList.contains('is-on')], ['Flicker', true], 'the chip with the flare on');
    await put({ flare: { motion: 'solar' } });
    eq(chip().textContent, 'Solar flare', 'the chip names the motion');
    await put({ flare: { motion: 'none' } });
    eq(chip().textContent, 'Still', 'the chip for the Still motion');
  },
  // Each motion shows its own rows and no others (spec 5.9). Preview is on and Respect sun off, so no note shows.
  async 'panel-rows'() {
    await fresh();
    const tail = { none: [], flicker: ['Strength', 'Speed', 'Unevenness'], breathe: ['Strength', 'Speed'], solar: ['Strength', 'Speed', 'Rays', 'Eruptions', 'Eruption size', 'Pattern'],
      aurora: ['Strength', 'Speed', 'Curtains', 'Pattern'], wind: ['Strength', 'Speed', 'Streaks', 'Direction', 'Pattern'], pulse: ['Strength', 'Speed', 'Rings'] };
    await put({ globe: { preview: true }, flare: { enabled: true, respectSun: false } });
    for (const motion of G().flare.MOTIONS) {
      await put({ flare: { motion: motion } });
      const head = motion === 'aurora' ? HEAD.slice(0, 3).concat(['Inner color'], HEAD.slice(3)) : HEAD;
      eq(flareRows(), head.concat(tail[motion]), 'rows for ' + motion);
    }
    await put({ flare: { motion: 'none', gradient: true } });
    eq(flareRows(), HEAD.slice(0, 3).concat(['Inner color'], HEAD.slice(3)), 'rows with the gradient on');
    ok(flareRow('Inner color').classList.contains('is-sub'), 'Inner color should be a sub-row');
    eq(allRows(flareSec()).filter(shown).filter(r => r.scrollWidth > r.clientWidth + 1).map(labelOf), [], 'rows wider than the panel');
  },
  async 'panel-notes'() {
    await fresh();
    const has = text => flareRows().includes(text);
    await put({ globe: { preview: true }, flare: { enabled: true, respectSun: false, motion: 'none' }, atmosphere: { enabled: true }, ocean: { mode: 'clear' } });
    ok(has(NOTE.air), 'flare and Atmosphere on, clear ocean: the note should show');
    eq(flareRows()[1], NOTE.air, 'the note sits under the Flare row');
    await put({ ocean: { mode: 'glass' } }); ok(has(NOTE.air), 'glass ocean: the note should show');
    await put({ ocean: { mode: 'solid' } }); ok(!has(NOTE.air), 'solid ocean: no note');
    await put({ ocean: { mode: 'clear' }, atmosphere: { enabled: false } }); ok(!has(NOTE.air), 'Atmosphere off: no note');
    await put({ atmosphere: { enabled: true }, flare: { enabled: false } }); ok(!has(NOTE.air), 'flare off: no note');

    await put({ atmosphere: { enabled: false }, flare: { enabled: true, motion: 'flicker' }, globe: { preview: false } });
    eq(flareRows().pop(), NOTE.preview, 'a moving motion with Preview off: the note comes last');
    await put({ globe: { preview: true } }); ok(!has(NOTE.preview), 'Preview on: no note');
    await put({ globe: { preview: false }, flare: { motion: 'none' } }); ok(!has(NOTE.preview), 'Still: no note');

    await put({ globe: { preview: true }, flare: { motion: 'wind', respectSun: true }, light: { enabled: false } });
    ok(has(NOTE.sun) && has('Direction') && !has(NOTE.wind), 'sun off: Atmosphere\'s note under Respect sun, and a Direction row: ' + flareRows());
    eq(flareRows()[flareRows().indexOf('Respect sun') + 1], NOTE.sun, 'the note sits under Respect sun');
    await put({ light: { enabled: true } });
    ok(!has(NOTE.sun) && !has('Direction') && has(NOTE.wind), 'sun on and respected: the wind note in place of Direction: ' + flareRows());
    eq(flareRows()[flareRows().indexOf('Streaks') + 1], NOTE.wind, 'the wind note sits where Direction was');
    await put({ flare: { respectSun: false } });
    ok(has('Direction') && !has(NOTE.wind), 'Respect sun off: Direction again');
    await put({ flare: { respectSun: true, motion: 'solar' } });
    ok(!has('Direction') && !has(NOTE.wind), 'another motion: neither');
  },
  async 'panel-menu'() {
    await fresh();
    await put({ flare: { enabled: true } });
    const row = flareRow('Motion'), sel = row.querySelector('select.field');
    ok(!!sel, 'the Motion row should be a menu');
    eq([...sel.options].map(o => o.value + ':' + o.textContent), ['none:Still', 'flicker:Flicker', 'breathe:Breathe', 'solar:Solar flare', 'aurora:Aurora', 'wind:Solar wind', 'pulse:Pulse rings'], 'the menu');
    eq([sel.value, row.classList.contains('is-changed'), sel.getAttribute('aria-label')], ['flicker', false, 'Flare motion'], 'the menu at its default');
    sel.value = 'solar'; sel.dispatchEvent(new Event('change', { bubbles: true })); await frames(3);
    eq([conf().flare.motion, row.classList.contains('is-changed')], ['solar', true], 'after choosing Solar flare');
    row.querySelector('button.reset').click(); await frames(3);
    eq([conf().flare.motion, sel.value, row.classList.contains('is-changed')], ['flicker', 'flicker', false], 'after its reset button');
    await put({ flare: { motion: 'aurora' } });
    eq(sel.value, 'aurora', 'the menu follows the design');
  },
  async 'panel-shuffle'() {
    await fresh();
    await put({ flare: { enabled: true, motion: 'solar' } });
    const btn = flareRow('Pattern').querySelector('button.btn'), seen = new Set([conf().flare.seed]);
    eq(btn.textContent, 'Shuffle', 'the button');
    for (let i = 0; i < 4; i++) { btn.click(); await frames(2); const v = conf().flare.seed; ok(Number.isInteger(v) && v >= 1 && v <= 9999, 'a seed out of range: ' + v); seen.add(v); }
    ok(seen.size >= 3, 'Shuffle should change the seed: ' + [...seen]);
    for (const motion of G().flare.MOTIONS) {
      await put({ flare: { motion: motion } });
      eq([motion, shown(flareRow('Pattern'))], [motion, ['solar', 'aurora', 'wind'].includes(motion)], 'Pattern row shown');
    }
  },
  async 'panel-colors'() {
    await fresh();
    const sec = sectionOf('Colors');
    sec.open = true; await frames(2);
    const labels = allRows(sec.querySelector('details.more')).map(labelOf), i = labels.indexOf('Glow inner');
    eq(labels.slice(i + 1, i + 3), ['Flare', 'Flare inner'], 'All colors after Glow inner');
    const hex = allRows(sec.querySelector('details.more')).find(r => labelOf(r) === 'Flare').querySelector('input.hex');
    eq(hex.value, conf().colors.flare, 'the Flare color shown');
    hex.value = '#12AB34'; hex.dispatchEvent(new Event('input', { bubbles: true })); await frames(3);
    eq(conf().colors.flare, '#12AB34', 'the Flare color after typing one');
    await put({ flare: { enabled: true } });
    eq(flareRow('Flare color').querySelector('input.hex').value, '#12AB34', 'the section\'s own color row follows');
  },
  // "+ Keyframe" offers Flare, and its card is Atmosphere's card: one Intensity row.
  async 'keyframe-card'() {
    await fresh();
    const labels = async type => {
      document.querySelector('#tl-add [data-type="' + type + '"]').click(); await frames(3);
      return allRows($('kf-card')).filter(shown).map(labelOf);
    };
    const item = document.querySelector('#tl-add [data-type="flare"]');
    ok(!!item, '"+ Keyframe" has no Flare');
    eq(item.textContent, 'Flare', 'its name in the menu');
    const air = await labels('atmosphere'), flare = await labels('flare');
    eq(conf().timeline.keyframes.map(k => k.type), ['atmosphere', 'flare'], 'the keyframes added');
    eq($('kf-title').textContent, 'Keyframe · Flare', 'the card\'s title');
    eq(flare, air, 'the Flare card\'s rows against the Atmosphere card\'s');
    eq(flare.filter(l => l === 'Intensity').length >= 1, true, 'an Intensity row');
  }
});

/* ---- themes (spec 5.10): the flare's colors are theme colors, and what was saved before them reads as it did ---- */
const colorNames = () => Object.keys(G().DEFAULT_CONFIG.colors);
const thirteen = list => { const o = {}; colorNames().slice(0, 13).forEach((k, i) => { o[k] = list[i]; }); return o; };
// Cyber Cyan as it was saved before the flare, and the pair the theme has now.
const CYBER = ['#03090C', '#020608', '#5CF2FF', '#0C3A44', '#00E5FF', '#134A55', '#FF3D9A', '#00E5FF', '#FF3D9A', '#00D8FF', '#B8F8FF', '#D6FBFF', '#FFE08A'];
const CYBER_FLARE = { flare: '#00E5FF', flareInner: '#D6FBFF' };
// A theme of someone's own from before the flare: 13 colors, and no built-in theme has them.
const TEAL = ['#101418', '#0C1014', '#2E8B8B', '#123838', '#3CB8B8', '#1E3A3A', '#FFAA33', '#3CB8B8', '#FFAA33', '#3CB8B8', '#DFFFFF', '#FFF8F0', '#FFD890'];
const flarePair = c => ({ flare: c.colors.flare, flareInner: c.colors.flareInner });
const defaultPair = () => flarePair(G().DEFAULT_CONFIG);
const themeShown = doc => { const l = [...(doc || document).querySelectorAll('.themes label.theme')].find(x => x.querySelector('input').checked); return l ? l.title : ''; };
const themeRadio = (doc, name) => { const l = [...doc.querySelectorAll('.themes label.theme')].find(x => x.title === name); return l ? l.querySelector('input') : null; };
const clearToasts = doc => { for (const t of (doc || document).querySelectorAll('#toasts .toast')) t.remove(); };
const frame = () => { const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:900px;height:700px;border:0;z-index:99'; return fr; };
const started = async fr => {
  await until(() => !!(fr.contentWindow && fr.contentWindow.GlobeDesigner), 20000, 'the designer in the frame');
  await fr.contentWindow.GlobeDesigner.ready;
};
// The designer opened as a fresh visit to a link, in a frame: what the first load does with it.
async function visit(design, use) {
  const fr = frame();
  fr.src = '/?visit=' + Date.now() + window.GlobeLib.encodeLink(design);
  document.body.append(fr);
  try { await started(fr); return await use(fr.contentWindow, fr.contentDocument); } finally { fr.remove(); }
}
// The designer in a frame with a templates store of its own, held in memory. files: { 'templates/_themes.json': text, ... }.
// Nothing the frame does reaches the real store: use() gets the store, whose puts lists the files the designer wrote
// and whose stray lists any other request that was not a read (each is refused).
async function withStore(files, use) {
  const store = { files: Object.assign({}, files), dirs: [], puts: [], stray: [] };
  window.__flareStore = store;
  const shim = function () {
    const S = parent.__flareStore, real = window.fetch.bind(window);
    const json = (v, status) => new Response(JSON.stringify(v), { status: status || 200, headers: { 'content-type': 'application/json' } });
    const under = p => (p ? p + '/' : '');
    const isDir = p => p === '' || S.dirs.indexOf(p) >= 0 || Object.keys(S.files).concat(S.dirs).some(f => f.indexOf(under(p)) === 0);
    const kind = p => (p in S.files ? 'file' : isDir(p) ? 'directory' : null);
    window.fetch = async (input, init) => {
      const u = new URL(typeof input === 'string' ? input : input.url, document.baseURI), m = ((init && init.method) || 'GET').toUpperCase();
      if (u.pathname === '/api/info') return json({ project: null, data: 'C:/memory/store', handoff: false });
      if (u.pathname === '/api/fs' || u.pathname.indexOf('/api/fs/') === 0) {
        const p = decodeURIComponent(u.pathname.slice('/api/fs'.length)).split('/').filter(Boolean).join('/'), k = kind(p), q = u.searchParams;
        if (m === 'GET' && q.has('stat')) return k ? json({ kind: k }) : json({ name: 'NotFoundError', message: 'not found' }, 404);
        if (m === 'GET' && q.has('list')) {
          const names = {};
          for (const f of Object.keys(S.files).concat(S.dirs)) if (f.indexOf(under(p)) === 0) { const n = f.slice(under(p).length).split('/')[0]; names[n] = kind(under(p) + n); }
          return json(Object.keys(names).map(n => ({ name: n, kind: names[n] })));
        }
        if (m === 'GET') return k === 'file' ? new Response(S.files[p], { status: 200 }) : json({ name: 'NotFoundError', message: 'not found' }, 404);
        if (m === 'PUT' && q.has('dir')) { S.dirs.push(p); return json({}); }
        if (m === 'PUT') { const b = init.body; S.files[p] = b && b.text ? await b.text() : String(b || ''); S.puts.push(p); return json({}); }
        if (m === 'DELETE') { for (const f of Object.keys(S.files)) if (f === p || f.indexOf(under(p)) === 0) delete S.files[f]; S.dirs = S.dirs.filter(d => d !== p && d.indexOf(under(p)) !== 0); return json({}); }
      }
      if (m !== 'GET') { S.stray.push(m + ' ' + u.pathname); return json({ message: 'refused by the test' }, 500); }
      return real(input, init);
    };
  };
  const html = await (await fetch('/index.html?store=' + Date.now())).text();
  ok(html.indexOf('<head>') >= 0, 'the designer page has no <head> to put the store in');
  const fr = frame();
  fr.srcdoc = html.replace('<head>', '<head><base href="' + location.origin + '/"><script>(' + shim + ')()</' + 'script>');
  document.body.append(fr);
  try { await started(fr); return await use(fr.contentWindow, fr.contentDocument, store); } finally { fr.remove(); delete window.__flareStore; }
}
const themesFile = list => JSON.stringify(list, null, 2) + '\n';
const templateFile = (name, design) => JSON.stringify(Object.assign({ meta: { name: name, savedAt: '2026-01-01T00:00:00.000Z' } }, design), null, 2) + '\n';
async function importJson(design) {
  $('btn-import').click(); await frames(2);
  ok($('dlg-import').open, 'Import JSON did not open');
  $('import-code').value = JSON.stringify(design);
  $('import-apply').click(); await frames(3);
  if ($('dlg-import').open) $('dlg-import').close();
  clearToasts();
}

Object.assign(checks, {
  // The default design and Reset read as Mono: Mono's flare pair is the default pair.
  async 'theme-default-mono'() {
    await fresh();
    eq(conf().theme, 'mono', 'the theme after Reset all');
    eq(themeShown(), 'Mono', 'the theme the panel shows');
    await put({ flare: { enabled: true, motion: 'solar' } });
    eq(conf().theme, 'mono', 'the theme with the flare on');
    await put({ colors: { flare: '#123456' } });
    eq(conf().theme, 'custom', 'a flare color is a theme color: changing it leaves the theme');
    await put({ colors: defaultPair() });
    eq(conf().theme, 'mono', 'and setting it back returns to it');
  },
  // A share link made before the flare, on Cyber Cyan: it has that theme's name and 13 colors.
  async 'theme-old-link'() {
    await visit({ theme: 'cyber', colors: thirteen(CYBER) }, async (w, doc) => {
      const c = w.GlobeDesigner.config;
      eq(c.theme, 'cyber', 'the theme of an old Cyber Cyan link');
      eq(flarePair(c), CYBER_FLARE, 'its flare colors');
      eq(themeShown(doc), 'Cyber Cyan', 'the theme its panel shows');
      eq(c.flare.enabled, false, 'the flare of a design from before it');
    });
    await visit({ theme: 'custom', colors: thirteen(CYBER) }, async (w, doc) => {
      const c = w.GlobeDesigner.config;
      eq(flarePair(c), defaultPair(), 'a link that names "custom" keeps the flare colors it has');
      eq(c.theme, 'custom', 'and its name');
    });
  },
  // The same design through Import JSON, which fills what a pasted config leaves out.
  async 'theme-old-import'() {
    await fresh();
    await importJson({ theme: 'cyber', colors: thirteen(CYBER) });
    eq(conf().theme, 'cyber', 'the theme of an old Cyber Cyan config');
    eq(flarePair(conf()), CYBER_FLARE, 'its flare colors');
    eq(themeShown(), 'Cyber Cyan', 'the theme the panel shows');
    await fresh();
    await importJson({ colors: thirteen(CYBER) });
    eq([conf().theme, flarePair(conf())], ['cyber', CYBER_FLARE], 'a config that names no theme takes the pair of the theme it matches');
    await fresh();
    await importJson({ theme: 'cyber', colors: Object.assign(thirteen(CYBER), { flare: '#123456' }) });
    eq(flarePair(conf()), { flare: '#123456', flareInner: CYBER_FLARE.flareInner }, 'a flare color the config gives is kept');
    eq(conf().theme, 'custom', 'and the design no longer reads as the theme');
    await fresh();
    await importJson({ theme: 'cyber', colors: Object.assign(thirteen(CYBER), { dots: '#000000' }) });
    eq(flarePair(conf()), defaultPair(), 'a design that does not match its theme keeps the defaults');
    await fresh();
  },
  // A theme someone saved before the flare has 13 colors: applying it leaves the flare's colors, and the design reads as it.
  async 'theme-saved-13'() {
    const old = { id: 'Old teal', name: 'Old teal', colors: thirteen(TEAL) };
    await withStore({ 'templates/_themes.json': themesFile([old]) }, async (w, doc, store) => {
      const D2 = w.GlobeDesigner, tick = () => new Promise(r => w.requestAnimationFrame(() => w.requestAnimationFrame(r)));
      await until(() => !!themeRadio(doc, 'Old teal'), 10000, 'the saved theme in the frame\'s panel');
      D2.apply({ colors: { flare: '#123456', flareInner: '#654321' } }); await tick();
      themeRadio(doc, 'Old teal').click(); await tick();
      const c = D2.config;
      eq(c.theme, 'Old teal', 'the theme after choosing it');
      eq(colorNames().slice(0, 13).map(k => c.colors[k]), TEAL, 'its 13 colors');
      eq(flarePair(c), { flare: '#123456', flareInner: '#654321' }, 'the flare\'s colors, which the theme does not have');
      eq(themeShown(doc), 'Old teal', 'the theme the panel shows');
      D2.apply({ colors: { flare: '#ABCDEF' } }); await tick();
      eq([D2.config.theme, themeShown(doc)], ['Old teal', 'Old teal'], 'the design still matches it after the flare color changes');
      D2.apply({ colors: { dots: '#000000' } }); await tick();
      eq(D2.config.theme, 'custom', 'another color changing leaves the theme, as before');
      // "Save theme" saves all 15 from now on, and leaves the older theme's 13 as they are.
      const name = doc.querySelector('input[aria-label="Name for the new theme"]');
      name.value = 'New teal';
      [...doc.querySelectorAll('button.btn')].find(b => b.textContent === 'Save theme').click();
      await until(() => store.puts.indexOf('templates/_themes.json') >= 0, 6000, 'the themes file to be written');
      const saved = JSON.parse(store.files['templates/_themes.json']);
      eq(saved.map(t => [t.id, Object.keys(t.colors).length]), [['Old teal', 13], ['New teal', 15]], 'the themes file: each theme and how many colors it has');
      eq(store.stray, [], 'writes outside the frame\'s own store');
    });
  },
  // A template saved before the flare, on Cyber Cyan, opens as Cyber Cyan; one that names "custom" opens as it was.
  async 'theme-old-template'() {
    const files = {
      'templates/old-cyber/old-cyber.config.json': templateFile('Old cyber', { theme: 'cyber', colors: thirteen(CYBER) }),
      'templates/old-custom/old-custom.config.json': templateFile('Old custom', { theme: 'custom', colors: Object.assign(thirteen(CYBER), { dots: '#0A0B0C' }) })
    };
    await withStore(files, async (w, doc, store) => {
      const D2 = w.GlobeDesigner, card = name => doc.querySelector('button.tpl-open[title="Apply ' + name + '"]');
      const settle2 = () => new Promise(r => w.setTimeout(r, 120));
      await until(() => !!card('Old cyber') && !!card('Old custom'), 10000, 'the two templates in the frame\'s panel');
      card('Old cyber').click(); await settle2();
      eq(D2.config.theme, 'cyber', 'the theme of an old Cyber Cyan template');
      eq(flarePair(D2.config), CYBER_FLARE, 'its flare colors');
      eq(themeShown(doc), 'Cyber Cyan', 'the theme the panel shows');
      card('Old custom').click(); await settle2();
      eq(D2.config.theme, 'custom', 'the theme of an old template with colors of its own');
      eq(D2.config.colors.dots, '#0A0B0C', 'its colors');
      eq(flarePair(D2.config), defaultPair(), 'its flare colors: the defaults');
      eq(store.puts, [], 'applying a template writes nothing');
      eq(store.stray, [], 'writes outside the frame\'s own store');
    });
  },
  // A theme keyframe made before the flare carries 13 colors: its card still names the theme.
  async 'theme-keyframe-13'() {
    await fresh();
    document.querySelector('#tl-add [data-type="theme"]').click(); await frames(3);
    const kfs = conf().timeline.keyframes;
    eq(kfs.map(k => k.type), ['theme'], 'the keyframe added');
    kfs[0].to = { colors: thirteen(CYBER) };
    await put({ timeline: { keyframes: kfs } });
    const kept = conf().timeline.keyframes[0].to.colors;
    eq(colorNames().slice(0, 13).map(k => kept[k]), CYBER, 'the keyframe\'s 13 colors');
    eq(['flare', 'flareInner'].map(k => (k in kept ? kept[k] : 'design')), ['design', 'design'], 'the flare colors it carries: none, so they stay as designed');
    ok(shown($('kf-card')), 'the keyframe\'s card is not open');
    const pick = [...$('kf-card').querySelectorAll('select')].find(x => [...x.options].some(o => o.value === 'cyber'));
    ok(!!pick, 'the card has no Theme menu');
    eq(pick.value, 'cyber', 'the theme the card names');
    eq(flarePair(conf()), defaultPair(), 'the design\'s own flare colors');
    await fresh();
  },
  // Randomize applies a theme, flare colors included, and changes nothing else of the flare.
  async 'randomize-keeps-flare'() {
    await fresh();
    await put({ flare: { enabled: true, motion: 'aurora', strength: 0.7, intensity: 0.8 } });
    const before = JSON.stringify(conf().flare);
    for (let i = 0; i < 6; i++) {
      $('btn-random').click(); await frames(3); clearToasts();
      eq(JSON.stringify(conf().flare), before, 'the flare\'s settings after Randomize ' + (i + 1));
      const id = conf().theme;
      ok(id !== 'custom', 'Randomize left no theme');
      await put({ colors: {} });                                    // the designer works the theme out again from all 15 colors
      eq(conf().theme, id, 'the theme after Randomize ' + (i + 1) + ', worked out from the colors');
    }
    await fresh();
  }
});

/* ---- exports (spec 5.11): the flare module travels only with a design that has the flare on ---- */
Object.assign(checks, {
  async 'export-module'() {
    await fresh();
    const has = c => D().engineSource(c).indexOf("name: 'flare'") >= 0;
    const plain = D().engineSource(conf());
    ok(!has(conf()), 'the flare module is in a plain export');
    await put({ flare: { motion: 'solar', strength: 1 } });
    eq(D().engineSource(conf()), plain, 'a flare that is off changes the engine file');
    await put({ flare: { enabled: true } });
    const src = D().engineSource(conf()), at = src.indexOf("name: 'flare'");
    ok(at > plain.length - 1, 'the flare module follows the engine: ' + at + ' of ' + src.length);
    const mod = src.slice(plain.length);
    ok(src.indexOf(plain) === 0 && plain.indexOf('uMot') < 0, 'the module follows the engine, which has none of it');
    ok(mod.indexOf('uMot') > 0 && mod.indexOf('uEv[6]') > 0 && mod.indexOf('// ') < 0, 'the shader is carried and its code comments are not');
    document.querySelector('#tl-add [data-type="draw"]').click(); await frames(3);
    const all = D().engineSource(conf()), order = ["name: 'timeline'", "name: 'draw'", "name: 'flare'"].map(x => all.indexOf(x));
    ok(order[0] > 0 && order[1] > order[0] && order[2] > order[1], 'order: timeline, draw, flare: ' + order.join());
    await fresh();
  }
});

// An export tab's text, read from the Export dialog the way a person would copy it.
async function exportText(id) {
  const dlg = $('dlg-export');
  if (!dlg.open) $('btn-export').click();
  document.querySelector('#export-tabs [data-id="' + id + '"]').click();
  const code = $('export-code');
  let last = null;
  for (let i = 0; i < 100; i++) { await wait(50); if (code.value && code.value === last) break; last = code.value; }
  const text = code.value;
  if (dlg.open) dlg.close();
  return text;
}
Object.assign(checks, {
  // The exported page, run as it is: it draws the flare outside the globe's edge, nothing inside it, and says nothing in the console.
  async 'export-page-runs'() {
    let fr;
    try {
      await fresh();
      await put({ flare: { enabled: true, motion: 'solar', strength: 1 }, globe: { scale: 0.6 } });
      const page = await exportText('page'), make = 'const globe = AnimatedGlobe.create(';
      ok(page.indexOf("name: 'flare'") > 0, 'the page\'s engine has no flare module');
      eq(page.split(make).length, 2, 'the line that creates the globe, counted');
      const spy = '<script>window.__log=[];for(const k of ["error","warn"]){const f=console[k];console[k]=function(){window.__log.push(k+": "+[].join.call(arguments," "));return f.apply(console,arguments);};}window.addEventListener("error",e=>window.__log.push("error: "+e.message));</' + 'script>';
      const probe = 'AnimatedGlobe.use({ name: "probe", init: function (ctx) { window.__ctx = ctx; return {}; } });\n';
      fr = frame();
      fr.srcdoc = page.replace('<head>', '<head>' + spy).replace(make, probe + make);
      document.body.append(fr);
      const w = fr.contentWindow;
      await until(() => !!w.__ctx && w.__ctx.state().R > 0, 15000, 'the exported page to start its globe');
      const m = { globe: w.eval('globe'), ctx: w.__ctx };
      await until(() => !!m.globe.getStats().land, 20000, 'the exported page to load its coastline');
      await wait(900);
      const g = geo(m), on = await pixels(m);
      m.globe.update({ flare: { enabled: false } });
      await wait(900);
      const off = await pixels(m);
      eq(diffs(on, off, g, inside(g)), 0, 'pixels inside the globe that the flare changed');
      ok(diffs(on, off, g, outside(g)) > 100, 'the flare drew nothing outside the edge: ' + diffs(on, off, g, outside(g)) + ' pixels differ');
      eq(w.__log.slice(), [], 'the page\'s console');
    } finally { if (fr) fr.remove(); await fresh(); }
  }
});

/* ---- after the whole-branch review ---- */
// How much the picture outside the edge changes in the 0.02 s of clock around t: the mean change of a pixel's alpha, 0..255.
async function changeAt(m, g, t) {
  await pin(m, t - 0.01); const a = await pixels(m);
  await pin(m, t + 0.01); const b = await pixels(m);
  let sum = 0, n = 0;
  each(a, g, (d, i) => { if (d > g.R + 1) { sum += Math.abs(a.data[i + 3] - b.data[i + 3]); n++; } });
  return sum / n;
}
Object.assign(checks, {
  // The shader's clock starts again every 3600 seconds of motion, so that its numbers stay small. Nothing may show it:
  // the frame just after is as close to the frame just before as any two frames that far apart.
  // Flicker, Breathe and Pulse rings at the ends of their ranges stay inside the quad the module draws.
  async 'within-extent-movers'() {
    moving();
    for (const motion of MOVERS) for (const speed of [1, 3]) {
      const m = await mount(deep(BARE, { globe: { scale: 0.4 }, flare: { enabled: true, motion: motion, intensity: 2, softness: 1, thickness: 0.3, strength: 1, detail: 1, speed: speed } }));
      try {
        await hide(m);
        // 2 s is Breathe breathed in; the rest catch a ring near the rim, midway and at the end of its way, and a gutter or two
        for (const t of [0, 0.05, 0.37, 1.2, 2, 2.35, 7.9]) { await pin(m, t); await withinExtent(m, motion + ' at speed ' + speed + ', ' + t + ' s'); }
        m.globe.update({ flare: { detail: 0, thickness: 0.05 } });
        await pin(m, 2); await withinExtent(m, motion + ' at speed ' + speed + ', thin, detail 0');
      } finally { gone(m); }
    }
  },
  async 'clock-wrap'() {
    moving();
    for (const flare of [{ motion: 'flicker', detail: 1 }, { motion: 'solar' }, { motion: 'aurora' }, { motion: 'wind', detail: 1 }]) {
      const m = await mount(deep(BARE, { flare: Object.assign({ enabled: true, strength: 1, thickness: 0.6 }, flare) }));
      try {
        await hide(m);
        const g = geo(m), usual = Math.max(await changeAt(m, g, 1800), await changeAt(m, g, 2700.3), await changeAt(m, g, 911.7));
        ok(usual > 0, flare.motion + ': nothing moves in 0.02 s, so the check proves nothing');
        for (const t of [3600, 7200, 36000]) {
          const wrap = await changeAt(m, g, t);
          ok(wrap <= usual * 3 + 0.2, flare.motion + ': the picture jumps where the clock starts again at ' + t + ' s: a pixel changes by ' + wrap.toFixed(2) + ' on average, against ' + usual.toFixed(2) + ' in any other 0.02 s');
        }
      } finally { gone(m); }
    }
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
