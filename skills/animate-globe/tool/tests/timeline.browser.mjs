// Dev-only: phase 4 browser checks, imported into the designer page from the dev server.
// run(names) -> { pass, fail: [{ name, message }] }. Browser only: no Node APIs.
const G = () => window.AnimatedGlobe, D = () => window.GlobeDesigner;
const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
const eq = (a, b, msg) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error((msg || 'values differ') + ': ' + x + ' !== ' + y); };
const near = (a, b, tol, msg) => { if (!(Math.abs(a - b) <= tol)) throw new Error((msg || 'not near') + ': ' + a + ' vs ' + b + ' (±' + tol + ')'); };
const frames = (n = 2) => new Promise(r => { const f = () => (n-- <= 0 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 3000, what = 'condition') => { const t = performance.now(); while (!fn()) { if (performance.now() - t > ms) throw new Error('timed out waiting for ' + what); await frames(1); } };

// Each globe's module context, by its host element: a probe module that does nothing else.
const ctxs = new Map();
G().use({ name: 'probe', init: ctx => { ctxs.set(ctx.host, ctx); return {}; } });

const BASE = { globe: { scale: 0.8, fit: 'contain', offsetX: 0, offsetY: 0, preview: false, latitude: 0, longitude: 0 }, light: { enabled: false }, land: { detail: 0.2 } };
const deep = (a, b) => { const o = Object.assign({}, a); for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' ? deep(a[k], b[k]) : b[k]; return o; };
// A globe in its own 400 px box. Resolves { globe, el, ctx, events } once it has drawn; events collects onTimeline calls.
async function mount(cfg, options) {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;width:400px;height:400px';
  document.body.append(el);
  const events = [];
  const globe = G().create(el, deep(BASE, cfg || {}), Object.assign({ maxDpr: 1, onTimeline: e => events.push(Object.assign({}, e)) }, options || {}));
  await frames(2);
  return { globe: globe, el: el, ctx: ctxs.get(el), events: events };
}
const gone = m => { m.globe.destroy(); ctxs.delete(m.el); m.el.remove(); };
const radius = m => m.globe.getStats().radius;
const plain = v => JSON.parse(JSON.stringify(v));
function drag(el, dx) {
  const c = el.querySelector('canvas'), r = c.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const ev = (type, px) => c.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'mouse', button: 0, buttons: 1, clientX: px, clientY: y }));
  ev('pointerdown', x); ev('pointermove', x + dx / 2); ev('pointermove', x + dx); ev('pointerup', x + dx);
}

const checks = {
  /* ---- Task 2: the design and the config in effect ---- */
  async 'override-scale'() {
    const m = await mount();
    try {
      const r = radius(m);
      m.ctx.override('globe.scale', 0.4); await frames(3);
      near(radius(m), r / 2, 0.6, 'radius under the override');
      eq(m.globe.getConfig().globe.scale, 0.8, 'designed scale');
      eq(m.ctx.value('globe.scale'), 0.4, 'value');
      eq(m.ctx.design().globe.scale, 0.8, 'design()'); eq(m.ctx.config().globe.scale, 0.4, 'config()');
      m.ctx.override('globe.scale', undefined); await frames(3);
      near(radius(m), r, 0.6, 'radius once released');
      eq(m.ctx.value('globe.scale'), undefined, 'value once released');
    } finally { gone(m); }
  },
  async 'override-style'() {
    const m = await mount({ land: { style: 'dots' } });
    try {
      m.ctx.override('land.style', 'solid'); m.ctx.override('arcs.enabled', true); await frames(3);
      eq(m.ctx.config().land.style, 'solid', 'style in effect'); eq(m.ctx.config().arcs.enabled, true, 'arcs in effect');
      eq(m.globe.getConfig().land.style, 'dots', 'designed style'); eq(m.globe.getConfig().arcs.enabled, false, 'designed arcs');
      m.globe.update({ globe: { grid: false } }); await frames(2);
      eq(m.ctx.config().land.style, 'solid', 'style in effect after an update');
      eq(m.globe.getConfig().land.style, 'dots', 'designed style after an update');
    } finally { gone(m); }
  },
  async 'view-shortest'() {
    const m = await mount({ globe: { longitude: 170 } });
    try {
      m.ctx.view(0, -170, true); await frames(2);
      near(m.ctx.state().lon, 190, 0.01, 'longitude');
      m.ctx.view(20, -160); await wait(700);
      near(m.ctx.state().lon, 200, 0.5, 'eased longitude'); near(m.ctx.state().lat, 20, 0.5, 'eased latitude');
    } finally { gone(m); }
  },
  async 'designed-view'() {
    const m = await mount({ globe: { longitude: 20 }, timeline: { enabled: true, keyframes: [{ type: 'zoom', to: { scale: 'design' } }] } }, { timeline: 'manual' });
    try {
      m.ctx.view(10, 50, true); await frames(2);
      eq(m.globe.getConfig().globe.longitude, 20, 'designed longitude with a timeline');
      eq(m.globe.getView().longitude, 50, 'live view');
      m.globe.update({ timeline: { enabled: false } }); await frames(2);
      eq(m.globe.getConfig().globe.longitude, 50, 'longitude without a timeline');
    } finally { gone(m); }
  },
  async 'drag-off'() {
    const m = await mount({ interaction: { drag: false, onHover: 'stop' } });
    try {
      drag(m.el, 80);
      m.el.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      await wait(300);
      eq(m.ctx.state().lon, 0, 'longitude'); eq(m.ctx.state().inputs, 0, 'inputs');
      m.globe.update({ interaction: { drag: true } });
      drag(m.el, 80); await wait(300);
      ok(m.ctx.state().lon !== 0, 'a drag does nothing with drag on'); eq(m.ctx.state().inputs, 1, 'inputs with drag on');
    } finally { gone(m); }
  },
  async 'module-api'() {
    G().use({ name: 'hello', init: () => ({ api: { hello: () => 1 } }) });
    const m = await mount();
    try { eq(m.globe.hello(), 1, 'hello()'); }
    finally { gone(m); G().use({ name: 'hello', init: () => ({}) }); }
  },
  async 'state-input'() {
    const m = await mount();
    try {
      const s = m.ctx.state();
      eq([s.hovering, s.dragging, s.inputs], [false, false, 0], 'at rest');
      m.el.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      eq(m.ctx.state().inputs, 1, 'after a key');
    } finally { gone(m); }
  }
};

/* ---- Task 4: playback ---- */
const lin = k => Object.assign({ ease: 'linear' }, k);
const withTl = (kfs, more, tl) => deep({ timeline: Object.assign({ enabled: true, keyframes: kfs.map(lin) }, tl) }, more || {});
const ZOOM = [{ type: 'zoom', at: 0, dur: 0.5, from: { scale: { rel: 0.5 } }, to: { scale: 'design' } }];
const st = m => m.globe.timeline.state();
const layerOf = el => el.querySelector('svg[data-globe-overlays]');
const hover = (el, on) => { const c = el.querySelector('canvas'), r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent(on ? 'pointermove' : 'pointerleave', { bubbles: true, pointerType: 'mouse', clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); };
Object.assign(checks, {
  async 'once-plays-and-ends'() {
    const m = await mount(withTl(ZOOM));
    try {
      const full = 0.8 * 200;                                        // scale × half the 400 px box
      ok(radius(m) < full * 0.75, 'did not start small: ' + radius(m));
      eq(st(m).state, 'playing', 'state while it plays'); eq(st(m).duration, 0.5, 'duration');
      await until(() => st(m).state === 'ended', 2000, 'ended');
      await until(() => m.ctx.value('globe.scale') === undefined, 1500, 'the override to be released');
      near(radius(m), full, 0.6, 'radius at rest');
    } finally { gone(m); }
  },
  async 'once-skip'() {
    const m = await mount(withTl([{ type: 'zoom', at: 0, dur: 3, from: { scale: { rel: 0.5 } }, to: { scale: 'design' } }], { interaction: { onHover: 'stop' } }));
    try {
      await wait(150);
      hover(m.el, true); await wait(100);
      eq(st(m).state, 'playing', 'hover does nothing in Once');
      drag(m.el, 30);
      await until(() => st(m).state === 'ended', 300, 'ended after a drag');
      await wait(550);
      near(radius(m), 160, 0.6, 'radius after the skip'); eq(m.ctx.value('globe.scale'), undefined, 'override');
    } finally { gone(m); }
  },
  async 'loop-returns'() {
    const m = await mount(withTl(ZOOM, null, { play: 'loop' }));
    try {
      await until(() => st(m).state === 'returning', 2000, 'returning');
      await until(() => st(m).state === 'playing' && st(m).t < 0.3, 2000, 'a second pass');
      ok(radius(m) < 130, 'second pass did not start small: ' + radius(m));
      ok(m.events.some(e => e.state === 'returning'), 'onTimeline never said returning');
    } finally { gone(m); }
  },
  async 'loop-delay-pause'() {
    const m = await mount(withTl([{ type: 'zoom', at: 0, dur: 4, from: { scale: { rel: 0.5 } }, to: { scale: 'design' } }], { interaction: { onHover: 'stop' } }, { play: 'loop', delayPause: 0.3 }));
    try {
      await wait(300);
      hover(m.el, true);
      await until(() => st(m).state === 'paused', 300, 'paused');
      const p = st(m).t;
      await wait(600);
      near(st(m).t, p, 0.001, 't while paused');
      near(radius(m), 160, 0.6, 'the End state shows while paused');
      hover(m.el, false);
      await until(() => st(m).state === 'waiting', 300, 'waiting');
      const t0 = performance.now();
      await until(() => st(m).state === 'returning', 1000, 'returning');
      near((performance.now() - t0) / 1000, 0.3, 0.15, 'the wait');
      await until(() => st(m).state === 'playing', 1500, 'playing again');
      near(st(m).t, p, 0.1, 't when it plays on');
    } finally { gone(m); }
  },
  async 'manual-seek'() {
    const m = await mount(withTl(ZOOM), { timeline: 'manual' });
    try {
      await wait(200);
      eq(st(m).state, 'idle', 'state at first'); near(radius(m), 160, 0.6, 'radius at first');
      drag(m.el, 20); await frames(2);
      eq(st(m).state, 'idle', 'a drag changes nothing in manual');
      m.globe.timeline.seek(0); await frames(3);
      eq(st(m).state, 'paused', 'state after seek'); near(radius(m), 80, 0.6, 'radius at 0');
      m.globe.timeline.seek(0.25); await frames(3);
      near(radius(m), 120, 0.6, 'radius at 0.25');
      m.globe.timeline.seek(99); await frames(3);
      eq([st(m).state, st(m).t], ['ended', 0.5], 'a seek to the end'); near(radius(m), 160, 0.6, 'radius at the end');
      m.globe.timeline.seek(0.1); m.globe.timeline.play(); await wait(120); m.globe.timeline.pause();
      const t = st(m).t;
      ok(t > 0.15 && t < 0.4, 't after a short play: ' + t);
      await wait(150);
      eq(st(m).t, t, 't after pause'); eq(st(m).state, 'paused', 'state after pause');
      m.globe.timeline.restart(); await frames(2);
      ok(st(m).t < 0.1 && st(m).state === 'playing', 'restart');
    } finally { gone(m); }
  },
  async 'overlay-fade'() {
    const m = await mount(withTl([{ type: 'overlayFadeIn', target: 'a', at: 0, dur: 0.4 }, { type: 'overlayStop', target: 'b', at: 0.2 }], { overlays: [{ id: 'a', text: 'A', opacity: 0.8 }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }] }), { timeline: 'manual' });
    try {
      const op = id => +layerOf(m.el).querySelector('g[id$="-' + id + '"]').getAttribute('opacity');
      await frames(3);
      eq([op('a'), op('b'), op('c')], [0.8, 0, 1], 'at rest: the states the timeline ends on');
      m.globe.timeline.seek(0); await frames(3);
      eq([op('a'), op('b'), op('c')], [0, 0, 1], 'at 0');
      m.globe.timeline.seek(0.2); await frames(3);
      near(op('a'), 0.4, 0.01, 'half faded');
    } finally { gone(m); }
  },
  async 'opacity-all'() {
    const m = await mount(withTl([{ type: 'opacity', at: 0, dur: 0.4, from: { opacity: 0 }, to: { opacity: 'design' } }], { overlays: [{ id: 'a', text: 'A' }] }), { timeline: 'manual' });
    try {
      const c = m.el.querySelector('canvas');
      c.style.opacity = '0.9';
      m.globe.timeline.seek(0); await frames(3);
      eq(+getComputedStyle(c).opacity, 0, 'canvas at 0'); eq(+getComputedStyle(layerOf(m.el)).opacity, 0, 'overlay layer at 0');
      m.globe.timeline.seek(0.2); await frames(3);
      near(+getComputedStyle(c).opacity, 0.45, 0.01, 'canvas halfway'); near(+getComputedStyle(layerOf(m.el)).opacity, 0.5, 0.01, 'layer halfway');
      m.globe.timeline.seek(9); await frames(3);
      eq(c.style.opacity, '0.9', 'the canvas\'s own opacity at rest'); eq(+getComputedStyle(layerOf(m.el)).opacity, 1, 'layer at rest');
    } finally { gone(m); }
  },
  async 'rotation-shortest'() {
    const m = await mount(withTl([{ type: 'rotation', at: 0, dur: 0.5, to: { lat: 0, lon: -170 } }], { globe: { longitude: 170 } }));
    try {
      const seen = [];
      await until(() => { seen.push(m.ctx.state().lon); return st(m).state === 'ended'; }, 2000, 'ended');
      await frames(2);
      ok(seen.every(l => l >= 169.9 && l <= 190.1), 'went the long way: ' + seen.map(l => Math.round(l)).join(','));
      near(m.ctx.state().lon, 190, 0.01, 'longitude at the end');
    } finally { gone(m); }
  },
  async 'rotation-lands'() {
    const m = await mount(withTl([{ type: 'rotation', at: 0, dur: 0.3, to: { lat: 20, lon: 40 } }, { type: 'zoom', at: 0, dur: 0.8, to: { scale: 0.6 } }]), { timeline: 'manual' });
    try {
      m.globe.timeline.seek(0.15); await frames(3);
      const mid = m.ctx.state().lon;
      ok(mid > 5 && mid < 35, 'halfway there: ' + mid);
      m.globe.timeline.seek(0.2); await frames(3);
      ok(m.ctx.state().lon > mid && m.ctx.state().lon < 40, 'a scrub on within the keyframe keeps its starting point: ' + m.ctx.state().lon);
      m.globe.timeline.seek(0); await frames(3);
      ok(m.ctx.state().lon < 39, 'scrubbing back finished the turn: ' + m.ctx.state().lon);
      m.globe.timeline.play();
      await until(() => st(m).t > 0.5, 2000, 'past the rotation');
      near(m.ctx.state().lon, 40, 0.01, 'longitude once the rotation is over'); near(m.ctx.state().lat, 20, 0.01, 'latitude');
    } finally { gone(m); }
  },
  async 'config-never-animated'() {
    const cfg = withTl([{ type: 'zoom', at: 0, dur: 0.4, from: { scale: 0.2 }, to: { scale: 'design' } }, { type: 'theme', at: 0, dur: 0.4, from: { colors: { dots: '#FF0000' } }, to: { colors: { dots: 'design' } } },
      { type: 'rotation', at: 0, dur: 0.4, from: { lon: 90 }, to: { lon: 'design' } }, { type: 'arcs', at: 0.1, to: { enabled: true } }]);
    const m = await mount(cfg);
    try {
      const want = JSON.stringify(m.ctx.design());
      let n = 0;
      await until(() => { n++; if (JSON.stringify(m.globe.getConfig()) !== want) throw new Error('getConfig() changed at t = ' + st(m).t); return st(m).state === 'ended'; }, 2000, 'ended');
      ok(n > 5, 'sampled only ' + n + ' frames');
    } finally { gone(m); }
  },
  async 'design-edit-follows'() {
    const m = await mount(withTl(ZOOM));
    try {
      await wait(100);
      m.globe.update({ globe: { scale: 0.5 } });
      await until(() => st(m).state === 'ended' && m.ctx.value('globe.scale') === undefined, 2500, 'ended and released');
      near(radius(m), 100, 0.6, 'radius for the new scale');
    } finally { gone(m); }
  },
  async 'destroy-mid-play'() {
    const m = await mount(withTl(ZOOM, null, { play: 'loop', delayPause: 0.1 }));
    const errs = [], onErr = e => errs.push(String(e.message || e.reason));
    window.addEventListener('error', onErr); window.addEventListener('unhandledrejection', onErr);
    try {
      await wait(150);
      gone(m);
      const n = m.events.length;
      await wait(400);
      eq(m.events.length, n, 'onTimeline calls after destroy'); eq(errs, [], 'errors');
    } finally { window.removeEventListener('error', onErr); window.removeEventListener('unhandledrejection', onErr); }
  },
  async 'on-timeline'() {
    const m = await mount(withTl(ZOOM));
    try {
      await until(() => st(m).state === 'ended', 2000, 'ended');
      await wait(100);
      const playing = m.events.filter(e => e.state === 'playing'), ended = m.events.filter(e => e.state === 'ended');
      ok(playing.length >= 3, 'playing reports: ' + playing.length);
      ok(playing.every((e, i) => i === 0 || e.t >= playing[i - 1].t), 't went backwards');
      eq(ended.length, 1, 'ended reports'); eq(ended[0].duration, 0.5, 'duration in the report');
    } finally { gone(m); }
  },
  async 'two-timelines'() {
    const a = await mount(withTl(ZOOM), { timeline: 'manual' }), b = await mount(withTl([{ type: 'zoom', at: 0, dur: 3, from: { scale: { rel: 0.25 } }, to: { scale: 'design' } }]));
    try {
      a.globe.timeline.seek(0); await frames(3);
      near(radius(a), 80, 0.6, 'the first, held at 0');
      ok(radius(b) < 80 && st(b).state === 'playing', 'the second plays on its own: ' + radius(b));
    } finally { gone(a); gone(b); }
  },
  // needs reduced motion emulated
  async 'reduced-motion-end'() {
    const m = await mount(withTl(ZOOM.concat([{ type: 'overlayFadeIn', target: 'a', at: 0, dur: 0.4 }, { type: 'overlayStop', target: 'b', at: 0.2 }]), { overlays: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }] }));
    try {
      const op = id => +layerOf(m.el).querySelector('g[id$="-' + id + '"]').getAttribute('opacity');
      await frames(3);
      eq(st(m).state, 'ended', 'state'); near(radius(m), 160, 0.6, 'radius'); eq([op('a'), op('b')], [1, 0], 'overlays');
      m.globe.timeline.play(); await frames(3);
      eq(st(m).state, 'ended', 'state after play()'); near(radius(m), 160, 0.6, 'radius after play()');
    } finally { gone(m); }
  },
  async 'light-time'() {
    const m = await mount(withTl([{ type: 'light', at: 0, dur: 0.4, from: { timeOfDay: 0 }, to: { timeOfDay: 12 } }], { light: { enabled: true, mode: 'time', now: false, date: '2026-03-20', clock: '12:00', zone: 'UTC' } }), { timeline: 'manual' });
    try {
      m.globe.timeline.seek(0); await wait(700);
      const midnight = m.globe.getSun().longitude;
      m.globe.timeline.seek(0.4 - 1e-6); await wait(700);
      const noon = m.globe.getSun().longitude;
      near(Math.abs(((midnight - noon) % 360 + 540) % 360 - 180), 180, 3, 'the sun moved half a turn: ' + midnight + ' → ' + noon);
      eq(m.globe.getConfig().light.clock, '12:00', 'designed clock');
    } finally { gone(m); }
  }
});

/* ---- Tasks 6 and 7: the designer's drawer ---- */
const $ = id => document.getElementById(id);
const conf = () => D().config;
const kfs = () => conf().timeline.keyframes;
const dRadius = () => D().globe.getStats().radius;
const shown = el => !!el && !el.closest('[hidden]') && el.getClientRects().length > 0;
const press = (target, key, more) => target.dispatchEvent(new KeyboardEvent('keydown', Object.assign({ key: key, bubbles: true, cancelable: true }, more)));
const ptr = (target, type, x, y, more) => target.dispatchEvent(new PointerEvent(type, Object.assign({ bubbles: true, cancelable: true, pointerId: 9, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y }, more)));
// Drags from the middle of an element by dx pixels: down on it, then moves and the release on the window.
function dragEl(el, dx, more) {
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  ptr(el, 'pointerdown', x, y, more); ptr(window, 'pointermove', x + dx / 2, y, more); ptr(window, 'pointermove', x + dx, y, more); ptr(window, 'pointerup', x + dx, y, more);
}
const pps = () => { const b = document.querySelector('#tl .tl-body'), tr = document.querySelector('#tl .tl-track'); return tr.clientWidth / +b.dataset.span; };
const bar = id => document.querySelector('#tl .tl-bar[data-id="' + id + '"]');
const kfOf = type => kfs().find(k => k.type === type);
const rowOf = (box, label) => [...box.querySelectorAll('.row')].find(r => { const l = r.querySelector('.lbl'); return l && l.textContent === label && !r.hidden; });
const setNum = (row, v) => { const i = row.querySelector('input[type="number"]'); i.value = String(v); i.dispatchEvent(new Event('input', { bubbles: true })); };
// The designer back at its defaults, with the drawer open (or shut) and nothing selected.
async function fresh(open) {
  $('btn-reset').click();
  for (const t of document.querySelectorAll('#toasts .toast')) t.remove();
  if (shown($('tl')) !== !!open) $('tl-toggle').click();
  if (open && $('tl').classList.contains('is-collapsed')) $('tl-collapse').click();
  await wait(450); await frames(2);
}
const intro = async id => { document.querySelector('#tl-intro [data-intro="' + id + '"]').click(); await frames(2); };
Object.assign(checks, {
  async 'tl-button-opens'() {
    await fresh(false);
    D().apply({ globe: { fit: 'contain' } }); await wait(450);     // so the radius follows the room the globe is given
    const r0 = dRadius(), root = document.documentElement;
    eq(shown($('tl')), false, 'drawer shown at first'); eq($('tl-toggle').getAttribute('aria-expanded'), 'false', 'aria-expanded at first');
    const b0 = parseFloat(getComputedStyle(root).getPropertyValue('--inset-b'));
    $('tl-toggle').click(); await wait(500);
    ok(shown($('tl')), 'the drawer did not open'); eq($('tl-toggle').getAttribute('aria-expanded'), 'true', 'aria-expanded');
    const b1 = parseFloat(getComputedStyle(root).getPropertyValue('--inset-b'));
    ok(b1 >= b0 + $('tl').offsetHeight, 'the bottom inset did not grow by the drawer: ' + b0 + ' → ' + b1);
    ok(dRadius() < r0 - 4, 'the globe did not make room: ' + r0 + ' → ' + dRadius());
    const tall = $('tl').offsetHeight;
    $('tl-collapse').click(); await wait(500);
    ok($('tl').offsetHeight < tall && $('tl').offsetHeight <= 56, 'collapsed height: ' + $('tl').offsetHeight);
    $('tl-collapse').click(); await frames(2);
    $('tl-toggle').click(); await wait(500);
    eq(shown($('tl')), false, 'drawer after closing'); near(dRadius(), r0, 0.6, 'radius after closing');
  },
  async 'tl-intro-adds'() {
    await fresh(true);
    eq(conf().timeline.enabled, false, 'enabled at first');
    await intro('zoomIn');
    const t = conf().timeline;
    eq([t.enabled, t.intro], [true, 'zoomIn'], 'timeline after Zoom in');
    eq(t.keyframes.map(k => k.type + ':' + k.group).sort(), ['opacity:intro', 'zoom:intro'], 'keyframes');
    eq($('tl-intro').querySelector('summary').textContent.trim(), 'Zoom in', 'menu label');
    await intro('fade');
    eq(kfs().map(k => k.type), ['opacity'], 'keyframes after Fade in'); eq(conf().timeline.intro, 'fade', 'intro');
    await intro('none');
    eq([conf().timeline.enabled, kfs().length], [false, 0], 'after None'); eq($('tl-intro').querySelector('summary').textContent.trim(), 'Intro', 'label after None');
  },
  async 'tl-play'() {
    await fresh(true); await intro('zoomIn');
    eq($('tl-time').textContent, '2.0 / 2.0 s', 'readout at rest');
    const full = dRadius();
    $('tl-play').click(); await wait(250);
    eq($('tl-play').getAttribute('aria-label'), 'Pause', 'button while playing');
    ok(dRadius() < full * 0.9, 'the globe did not start small: ' + dRadius() + ' of ' + full);
    await until(() => D().timeline.state().state === 'ended', 4000, 'ended');
    await frames(3);
    eq($('tl-time').textContent, '2.0 / 2.0 s', 'readout at the end'); eq($('tl-play').getAttribute('aria-label'), 'Play', 'button at the end');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    press(document.body, ' '); await wait(150);
    eq(D().timeline.state().state, 'playing', 'Space plays');
    press(document.body, ' '); await frames(2);
    eq(D().timeline.state().state, 'paused', 'Space pauses');
    const field = $('tl-delay');
    $('tl-mode').querySelector('input[value="loop"]').click(); await frames(2);
    field.focus(); press(field, ' '); await frames(2);
    eq(D().timeline.state().state, 'paused', 'Space in a field does nothing');
  },
  async 'tl-mode'() {
    await fresh(true); await intro('fade');
    eq(shown($('tl-delay')), false, 'Delay pause shown in Once');
    $('tl-mode').querySelector('input[value="loop"]').click(); await frames(2);
    eq(conf().timeline.play, 'loop', 'play'); ok(shown($('tl-delay')), 'Delay pause is hidden in Loop');
    $('tl-delay').value = '1.5'; $('tl-delay').dispatchEvent(new Event('input', { bubbles: true })); await frames(2);
    eq(conf().timeline.delayPause, 1.5, 'delayPause');
    $('tl-mode').querySelector('input[value="once"]').click(); await frames(2);
    eq(conf().timeline.play, 'once', 'play'); eq(shown($('tl-delay')), false, 'Delay pause shown after Once');
  },
  async 'tl-add-keyframe'() {
    await fresh(true); await intro('zoomIn');
    eq([...document.querySelectorAll('#tl-add [data-type^="zoom"]')].map(b => b.dataset.type + ':' + b.textContent), ['zoomIn:Zoom in', 'zoomOut:Zoom out'], 'zoom choices');
    const s = conf().globe.scale, r2 = v => Math.round(v * 100) / 100;
    document.querySelector('#tl-add [data-type="zoomIn"]').click(); await frames(2);
    let added = kfs().filter(k => k.type === 'zoom' && k.group === '');
    eq(added.length, 1, 'hand-made zooms');
    eq([added[0].at, added[0].from, added[0].to], [2, null, { scale: r2(Math.min(3, s * 1.5)) }], 'the new Zoom in');
    ok(shown($('kf-card')), 'the new keyframe is not selected');
    eq($('kf-card').querySelector('.kf-title').textContent, 'Keyframe · Zoom in', 'Zoom in title');
    eq(bar(added[0].id).title, 'Zoom in', 'Zoom in bar');
    document.querySelector('#tl-add [data-type="zoomOut"]').click(); await frames(2);
    added = kfs().filter(k => k.type === 'zoom' && k.group === '');
    eq(added.length, 2, 'hand-made zooms after Zoom out');
    // the playhead moved to the end of the Zoom in, so the Zoom out starts from its scale and brings the globe back
    eq([added[1].at, added[1].to], [3, { scale: r2(r2(Math.min(3, s * 1.5)) / 1.5) }], 'the new Zoom out');
    eq($('kf-card').querySelector('.kf-title').textContent, 'Keyframe · Zoom out', 'Zoom out title');
    eq([...document.querySelectorAll('#tl .tl-lane')].map(l => l.dataset.key).filter(k => k === 'zoom').length, 1, 'zooms share one lane');
    ok(document.querySelector('#tl-add [data-type="overlayFadeIn"]') === null, 'overlay types are offered with no overlays');
  },
  async 'tl-designed-view'() {
    await fresh(true); await intro('fade');
    const lon0 = conf().globe.longitude;
    ok(shown($('view-use')), 'Use current view is not shown');
    drag($('stage'), 80); await wait(400);
    eq(conf().globe.longitude, lon0, 'designed longitude after a drag');
    const live = D().globe.getView().longitude;
    ok(Math.abs(live - lon0) > 1, 'the globe did not turn: ' + live);
    eq(D().globe.getConfig().globe.longitude, lon0, 'getConfig()');
    $('view-use').click(); await frames(2);
    near(conf().globe.longitude, live, 3, 'designed longitude after Use current view');
    await intro('none');
    eq(shown($('view-use')), false, 'Use current view shown without a timeline');
    const lon1 = conf().globe.longitude;
    drag($('stage'), -80); await wait(400);
    ok(Math.abs(conf().globe.longitude - lon1) > 1, 'without a timeline a drag no longer writes the view');
  },
  async 'tl-link-roundtrip'() {
    await fresh(true); await intro('zoomIn');
    $('tl-mode').querySelector('input[value="loop"]').click();
    document.querySelector('#tl-add [data-type="atmosphere"]').click();
    await wait(800);
    const want = conf().timeline;
    eq(G().sanitize(window.GlobeLib.decodeLink(location.hash)).timeline, want, 'the link');
    const text = JSON.stringify(conf());
    $('btn-reset').click(); await frames(2);
    eq(kfs().length, 0, 'keyframes after a reset');
    $('import-code').value = text; $('import-apply').click(); await frames(2);
    eq(conf().timeline, want, 'after Import');
  },
  async 'tl-lanes'() {
    await fresh(true); await intro('zoomIn');
    D().apply({ overlays: [{ id: 'a', name: 'Title', text: 'Hi' }] });
    D().apply({ timeline: { keyframes: kfs().concat([{ type: 'overlayFadeIn', target: 'a', at: 1, dur: 1 }, { type: 'overlayStop', target: 'a', at: 3 }]) } });
    await frames(2);
    eq([...document.querySelectorAll('#tl .tl-lane')].map(l => l.dataset.key), ['zoom', 'opacity', 'overlay:a', 'end'], 'lanes');
    eq(document.querySelector('#tl .tl-lane[data-key="overlay:a"] .tl-lane-name').textContent, 'Title', 'overlay lane name');
    eq(document.querySelector('#tl .tl-bracket').textContent.trim(), 'Zoom in', 'intro bracket');
    ok(document.querySelector('#tl .tl-end'), 'no End state marker');
    const stop = kfs().find(k => k.type === 'overlayStop');
    ok(bar(stop.id).classList.contains('is-instant'), 'an instant type is not a diamond');
    ok(!bar(kfOf('zoom').id).classList.contains('is-instant'), 'a zoom is a diamond');
    const z = bar(kfOf('zoom').id).getBoundingClientRect();
    near(z.width, 2 * pps(), 2, 'a 2 s bar');
  },
  async 'tl-drag-bar'() {
    await fresh(true); await intro('zoomIn');
    const id = kfOf('zoom').id, k = pps();
    dragEl(bar(id), 100); await frames(2);
    const at1 = kfs().find(x => x.id === id).at;
    near(at1, Math.round(100 / k * 10) / 10, 1e-9, 'at after a drag'); ok(at1 > 0, 'the bar did not move');
    eq(kfs().find(x => x.id === id).dur, 2, 'dur after a move');
    dragEl(bar(id), 37, { shiftKey: true }); await frames(2);
    near(kfs().find(x => x.id === id).at, Math.round((at1 + 37 / k) * 100) / 100, 1e-9, 'at after a free drag');
    ok(shown($('kf-card')), 'a dragged bar is not selected');
  },
  async 'tl-resize-bar'() {
    await fresh(true); await intro('zoomIn');
    const id = kfOf('zoom').id, k = pps();
    dragEl(bar(id).querySelector('.tl-grip.is-r'), -60); await frames(2);
    const z = kfs().find(x => x.id === id);
    eq(z.at, 0, 'at after a resize'); near(z.dur, Math.round((2 - 60 / k) * 10) / 10, 1e-9, 'dur after a resize'); ok(z.dur < 2, 'the bar did not shrink');
    dragEl(bar(id).querySelector('.tl-grip.is-l'), 30); await frames(2);
    const y = kfs().find(x => x.id === id);
    near(y.at + y.dur, z.dur, 1e-9, 'the end stays put when the start is dragged'); ok(y.at > 0, 'the start did not move');
  },
  async 'tl-scrub'() {
    await fresh(true); await intro('zoomIn');
    const full = dRadius(), head = $('tl-playhead'), tr = document.querySelector('#tl .tl-track').getBoundingClientRect(), k = pps();
    const r = head.getBoundingClientRect(), y = r.top + 4;
    ptr(head, 'pointerdown', r.left + r.width / 2, y); ptr(window, 'pointermove', tr.left + 1 * k, y); await frames(4);
    eq($('tl-time').textContent, '1.0 / 2.0 s', 'readout mid-scrub');
    ok(dRadius() > full * 0.35 && dRadius() < full * 0.98, 'radius mid-zoom: ' + dRadius() + ' of ' + full);
    ptr(window, 'pointermove', tr.left, y); await frames(4);
    near(dRadius(), full * 0.3, 1, 'radius at 0');
    ptr(window, 'pointerup', tr.left, y); await frames(2);
    eq(D().timeline.state().state, 'paused', 'state after a scrub');
  },
  async 'tl-select-card'() {
    await fresh(true); await intro('zoomIn');
    const card = $('kf-card');
    eq(shown(card), false, 'card with nothing selected');
    bar(kfOf('zoom').id).click(); await frames(2);
    ok(shown(card), 'no card'); eq(card.querySelector('.kf-title').textContent, 'Keyframe · Zoom in', 'title');
    ok(!$('panel').contains(card), 'the card is in the side panel');
    for (const l of ['Start', 'Length', 'Easing', 'Scale', 'Relative to design']) ok(rowOf(card, l), 'no ' + l + ' row');
    setNum(rowOf(card, 'Length'), 1.2); await frames(2);
    eq(kfOf('zoom').dur, 1.2, 'dur after an edit');
    document.querySelector('#tl-add [data-type="atmosphere"]').click(); await frames(2);
    eq(card.querySelector('.kf-title').textContent, 'Keyframe · Atmosphere', 'title for the new keyframe');
    setNum(rowOf(card, 'Intensity'), 0.5); await frames(2);
    eq(kfOf('atmosphere').to, { intensity: 0.5 }, 'an absolute value');
    rowOf(card, 'Relative to design').querySelector('input[aria-label="On"]').click(); await frames(2);
    eq(kfOf('atmosphere').to, { intensity: { rel: 0.5 / conf().atmosphere.intensity } }, 'the same value, relative');
    eq(+rowOf(card, 'Intensity').querySelector('input[type="number"]').value, 0.5, 'the row still shows the result');
    rowOf(card, 'Relative to design').querySelector('input[aria-label="Off"]').click(); await frames(2);
    eq(kfOf('atmosphere').to, { intensity: 0.5 }, 'absolute again');
    const n = kfs().length;
    card.querySelector('[data-act="duplicate"]').click(); await frames(2);
    eq(kfs().length, n + 1, 'after Duplicate'); eq(kfs().filter(k => k.type === 'atmosphere').length, 2, 'atmosphere keyframes');
    card.querySelector('[data-act="delete"]').click(); await frames(2);
    eq(kfs().length, n, 'after Delete');
    card.querySelector('[data-act="close"]').click(); await frames(2);
    eq(shown(card), false, 'card after closing');
  },
  async 'tl-end-card'() {
    await fresh(true); await intro('fade');
    document.querySelector('#tl .tl-end').click(); await frames(2);
    const card = $('kf-card');
    eq(card.querySelector('.kf-title').textContent, 'End state', 'title');
    for (const l of ['Preview', 'Speed', 'Direction', 'On hover', 'Drag']) ok(rowOf(card, l), 'no ' + l + ' row');
    rowOf(card, 'Drag').querySelector('input[aria-label="Off"]').click(); await frames(2);
    eq(conf().interaction.drag, false, 'interaction.drag');
    rowOf(card, 'Preview').querySelector('input[aria-label="On"]').click(); await frames(2);
    eq(conf().globe.preview, true, 'globe.preview');
    setNum(rowOf(card, 'Speed'), 0.7); await frames(2);
    eq(conf().interaction.speed, 0.7, 'interaction.speed');
    const inPanel = [...document.querySelectorAll('#panel-body input[type="number"][aria-label="Rotation speed"]')].filter(i => !i.closest('#kf-card'))[0];
    eq(+inPanel.value, 0.7, 'the card and the panel show the same speed');
  },
  // The selected keyframe's card floats over the lower left of the stage, just above the drawer, as an overlay: showing
  // it, editing in it and closing it never move the globe, and never bring a hidden panel back.
  // Needs a viewport over 760 px wide.
  async 'tl-card-overlay'() {
    ok(!matchMedia('(max-width: 760px)').matches, 'this check needs a viewport over 760 px wide');
    await fresh(true); await intro('drawOn');
    const card = $('kf-card'), tl = $('tl'), panel = $('panel'), css = getComputedStyle(document.documentElement);
    const box = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); };
    // where the globe is: the insets it keeps clear of, its frame, its canvas and its radius
    const place = () => JSON.stringify([css.getPropertyValue('--inset-r'), css.getPropertyValue('--inset-b'), $('stage-frame').style.cssText, box($('globe')), Math.round(dRadius() * 10)]);
    const still = async (was, when) => { await wait(400); await frames(2); eq(place(), was, 'the globe moved ' + when); };
    const gap = () => tl.getBoundingClientRect().top - card.getBoundingClientRect().bottom;
    const before = place();
    eq(shown(card), false, 'card with nothing selected');
    bar(kfOf('landReveal').id).click(); await frames(2);
    ok(shown(card), 'no card');
    ok(!panel.contains(card), 'the card is in the side panel');
    ok(card.previousElementSibling === tl, 'the card does not follow the drawer in the page, so Tab from the lanes does not reach it next');
    const c = card.getBoundingClientRect(), t = tl.getBoundingClientRect(), p = panel.getBoundingClientRect();
    near(c.left, t.left, 1, 'the card\'s left edge, against the drawer\'s');
    near(gap(), 16, 1, 'the gap between the card and the drawer');
    ok(c.top >= 63, 'the card covers the top row of the stage: top ' + c.top);
    ok(c.right <= p.left - 15, 'the card reaches the panel: right ' + c.right + ', panel left ' + p.left);
    ok(c.width >= 280 && c.width <= 400, 'card width: ' + c.width);
    const hit = document.elementFromPoint(c.left + c.width / 2, c.top + 12);
    ok(card.contains(hit), 'the card is under something: ' + (hit && (hit.id || hit.className)));
    eq(card.getAttribute('aria-labelledby'), card.querySelector('.kf-title').id || 'no id on the title', 'the card is named by its title');
    await still(before, 'when a keyframe was selected');
    setNum(rowOf(card, 'Length'), 1.2); await frames(2);
    eq(kfOf('landReveal').dur, 1.2, 'dur after an edit in the card');
    await still(before, 'when the card was edited');
    // the End state's card is the same card, in the same place
    document.querySelector('#tl .tl-end').click(); await frames(2);
    eq(card.querySelector('.kf-title').textContent, 'End state', 'the End state\'s card');
    near(card.getBoundingClientRect().left, t.left, 1, 'the End state card\'s left edge'); near(gap(), 16, 1, 'the End state card\'s gap');
    await still(before, 'when the End state was selected');
    // a hidden panel stays hidden: bringing it back would move the globe
    try {
      $('panel-hide').click(); await wait(500); await frames(2);
      card.querySelector('[data-act="close"]').click(); await frames(2);
      eq(shown(card), false, 'card after closing');
      const away = place();
      ok(away !== before, 'hiding the panel did not move the globe, so this check cannot tell');
      bar(kfOf('landReveal').id).click(); await frames(2);
      ok(shown(card), 'no card with the panel hidden');
      ok(panel.classList.contains('is-hidden'), 'selecting a keyframe brought the hidden panel back');
      await still(away, 'when a keyframe was selected with the panel hidden');
    } finally { if (panel.classList.contains('is-hidden')) $('panel-show').click(); await wait(500); await frames(2); }
    await still(before, 'once the panel was back');
    // with little room above the drawer the card scrolls inside itself, and stays clear of the stage's top row
    try {
      document.documentElement.style.setProperty('--inset-b', (innerHeight - 64 - 16 - 160) + 'px'); await frames(2);
      const s = card.getBoundingClientRect();
      ok(s.top >= 63 && s.height <= 161, 'a squeezed card: top ' + s.top + ', height ' + s.height);
      ok(card.scrollHeight > card.clientHeight + 8 && getComputedStyle(card).overflowY === 'auto', 'a squeezed card does not scroll: ' + card.scrollHeight + ' in ' + card.clientHeight);
      card.scrollTop = 80;
      bar(kfOf('markers').id).click(); await frames(2);
      eq(card.scrollTop, 0, 'another keyframe\'s card opens scrolled down');
    } finally { window.dispatchEvent(new Event('resize')); await frames(2); }
    near(gap(), 16, 1, 'the gap after the squeeze');
    // the drawer's menus open over the card, as they must in a narrow window (the card is slid under one here)
    $('tl-add').querySelector('summary').click(); await frames(2);
    try {
      const cr = card.getBoundingClientRect();
      const it = [...document.querySelectorAll('#tl-add [role=menuitem]')].map(b => b.getBoundingClientRect()).find(r => r.top > cr.top + 8 && r.bottom < cr.bottom - 8);
      ok(it, 'no + Keyframe menu item at the card\'s height');
      card.style.left = Math.round(it.left + it.width / 2 - cr.width / 2) + 'px'; await frames(1);
      const top = document.elementFromPoint(it.left + it.width / 2, it.top + it.height / 2);
      ok(top && top.closest('#tl-add'), 'the + Keyframe menu opens under the card: ' + (top && (top.id || top.className)));
    } finally { card.style.left = ''; $('tl-add').open = false; await frames(1); }
    card.querySelector('[data-act="close"]').click(); await frames(2);
    eq(shown(card), false, 'card after closing');
    await still(before, 'after the card closed');
  },
  async 'tl-keys'() {
    await fresh(true); await intro('zoomIn');
    hover($('stage'), false);                                      // an earlier check may have left the pointer over the globe
    D().apply({ globe: { preview: false } }); await wait(1500);     // long enough for the globe to coast to rest
    const lon = D().globe.getView().longitude;
    const id = kfOf('zoom').id, at = () => kfs().find(k => k.id === id).at;
    bar(id).click(); await frames(2);
    press(bar(id), 'ArrowRight'); await frames(2); near(at(), 0.1, 1e-9, 'after →');
    press(bar(id), 'ArrowRight', { shiftKey: true }); await frames(2); near(at(), 1.1, 1e-9, 'after Shift →');
    press(bar(id), 'ArrowLeft'); await frames(2); near(at(), 1, 1e-9, 'after ←');
    ok(document.activeElement === bar(id), 'focus left the bar');
    press($('globe'), 'Delete'); await frames(2);
    ok(kfs().some(k => k.id === id), 'Delete on the globe removed the keyframe');
    press(bar(id), 'Delete'); await frames(2);
    ok(!kfs().some(k => k.id === id), 'Delete did not remove it'); eq(shown($('kf-card')), false, 'card after Delete');
    near(D().globe.getView().longitude, lon, 0.5, 'the arrows turned the globe');
  },
  async 'tl-overlay-removed'() {
    await fresh(true);
    D().apply({ overlays: [{ id: 'a', name: 'Title', text: 'Hi' }, { id: 'b', name: 'Mark', text: 'Yo' }] });
    document.querySelector('#tl-add [data-type="overlayFadeIn"]').click(); document.querySelector('#tl-add [data-type="overlayStop"]').click();
    document.querySelector('#tl-add [data-type="zoomIn"]').click(); await frames(2);
    eq(kfs().map(k => k.target), ['a', 'a', ''], 'targets');
    const del = [...document.querySelectorAll('.ov-card[data-id="a"] .tpl-menu button')].find(b => b.textContent === 'Delete');
    del.click(); await frames(2);
    eq(kfs().map(k => k.type), ['zoom'], 'keyframes after the overlay went');
    ok(!document.querySelector('#tl .tl-lane[data-key="overlay:a"]'), 'the lane is still there');
    const toast = [...document.querySelectorAll('#toasts .toast')].pop();
    ok(toast.textContent.indexOf('2 keyframes') >= 0, 'toast: ' + toast.textContent);
    toast.querySelector('button').click(); await frames(2);
    eq(kfs().length, 3, 'keyframes after Undo'); eq(conf().overlays.length, 2, 'overlays after Undo');
  },
  // needs a viewport under 760 px wide
  async 'tl-small'() {
    ok(matchMedia('(max-width: 760px)').matches, 'this check needs a viewport under 760 px wide');
    await fresh(true); await intro('zoomIn');
    eq([...document.querySelectorAll('#tl .tl-lane')].filter(shown).length, 0, 'lanes shown');
    const items = [...document.querySelectorAll('#tl .tl-list button')].filter(shown);
    eq(items.length, 3, 'list items: two keyframes and the End state');
    items[0].click(); await frames(2);
    ok($('kf-card').querySelector('.kf-title').textContent.indexOf('Keyframe · ') === 0, 'a list item did not select its keyframe');
    await wait(500);
    const cr = $('kf-card').getBoundingClientRect();
    ok(cr.top >= 0 && cr.top < innerHeight - 40, 'the card is out of view: top ' + cr.top + ' of ' + innerHeight);
    ok($('panel-body').firstElementChild === $('kf-card'), 'on a small screen the card does not head the sheet');   // no room over the stage here
    ok($('tl').getBoundingClientRect().bottom <= $('panel').getBoundingClientRect().top + 57, 'the drawer is under the sheet');
    const at = document.activeElement;
    ok(at && at.matches('.tl-item.is-sel'), 'focus left the list after a tap: it is on ' + (at ? at.tagName + '.' + at.className : 'nothing'));
    press(at, 'ArrowRight'); await frames(2);
    ok(document.activeElement && document.activeElement.matches('.tl-item.is-sel'), 'focus left the list after a nudge');
    // the card lives in the sheet here, so a hidden sheet comes back for it
    $('kf-card').querySelector('[data-act="close"]').click(); await frames(2);
    $('panel-hide').click(); await frames(2);
    ok($('panel').classList.contains('is-hidden'), 'the sheet did not hide');
    [...document.querySelectorAll('#tl .tl-list button')].filter(shown)[0].click(); await wait(500);
    ok(!$('panel').classList.contains('is-hidden') && $('panel').classList.contains('is-open'), 'a hidden sheet did not come back for the card');
    ok(shown($('kf-card')), 'no card once the sheet was back');
  }
});

/* ---- Task 8: exports, the prompt, built-in templates ---- */
async function exportTab(id) {
  const dlg = $('dlg-export');
  if (!dlg.open) $('btn-export').click();
  document.querySelector('#export-tabs [data-id="' + id + '"]').click();
  const code = $('export-code');
  let last = null;
  for (let i = 0; i < 100; i++) { await wait(50); if (code.value && code.value === last) break; last = code.value; }
  return code.value;
}
const closeExport = () => { const d = $('dlg-export'); if (d.open) d.close(); };
const OV_MARK = "name: 'overlays'", TL_MARK = "name: 'timeline'";
Object.assign(checks, {
  async 'export-engine-timeline'() {
    try {
      await fresh(true);
      const bare = await exportTab('engine'); closeExport();
      ok(bare.indexOf(TL_MARK) < 0, 'the module is in a plain export');
      await intro('zoomIn');
      const withTl = await exportTab('engine'); closeExport();
      ok(withTl.indexOf(TL_MARK) > 0, 'the module is missing from a design with a timeline');
      ok(withTl.indexOf(OV_MARK) < 0, 'the overlays module came along');
      ok(withTl.indexOf('Evaluation: pure') < 0, 'a comment was exported');
      const off = Object.assign(conf(), { timeline: Object.assign(conf().timeline, { enabled: false }) }), none = Object.assign(conf(), { timeline: Object.assign(conf().timeline, { keyframes: [] }) });
      ok(D().engineSource(off).indexOf(TL_MARK) < 0, 'exported for a timeline that is off'); ok(D().engineSource(none).indexOf(TL_MARK) < 0, 'exported for a timeline with no keyframes');
      D().apply({ overlays: [{ id: 'a', text: 'Hi' }] }); await frames(2);
      const both = await exportTab('engine'); closeExport();
      const e = both.indexOf('Animated Globe'), o = both.indexOf(OV_MARK), t = both.indexOf(TL_MARK);
      ok(e >= 0 && e < o && o < t, 'order: core, overlays, timeline: ' + [e, o, t].join());
    } finally { closeExport(); }
  },
  async 'export-page-plays'() {
    let fr;
    try {
      await fresh(true);
      D().apply({ globe: { fit: 'contain', scale: 0.8, preview: false } }); await intro('zoomIn');
      const text = await exportTab('page'); closeExport();
      const spy = '<script>window.__log=[];for(const k of ["error","warn"]){const f=console[k];console[k]=function(){window.__log.push(k+": "+[].join.call(arguments," "));return f.apply(console,arguments);};}window.addEventListener("error",e=>window.__log.push("uncaught: "+e.message));<' + '/script>';
      fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:800px;height:600px;border:0;z-index:99';
      fr.srcdoc = text.replace('<head>', '<head>' + spy);
      document.body.append(fr);
      const g = () => { try { return fr.contentWindow.eval('typeof globe === "object" ? globe : null'); } catch (e) { return null; } };
      await until(() => !!g() && !!g().timeline, 6000, 'the page to create its globe');
      let least = Infinity;
      await until(() => { const r = g().getStats().radius; if (r > 0) least = Math.min(least, r); return g().timeline.state().state === 'ended'; }, 8000, 'ended');
      await wait(800);
      near(g().getStats().radius, 0.8 * 300, 1, 'the designed radius: 0.8 of half of 600 px');
      ok(least < 0.6 * 240, 'the page never showed the globe small: ' + least);
      eq(g().getConfig().globe.scale, 0.8, 'getConfig() on the page');
      eq(fr.contentWindow.__log.slice(), [], 'console');
    } finally { if (fr) fr.remove(); closeExport(); }
  },
  async 'prompt-timeline'() {
    try {
      await fresh(true);
      const plain = await exportTab('prompt'); closeExport();
      ok(plain.indexOf('## Timeline') < 0 && plain.indexOf('timeline.play()') < 0, 'a design without a timeline talks about one');
      await intro('zoomIn');
      const once = await exportTab('prompt'); closeExport();
      for (const s of ['## Timeline', 'plays once', 'timeline.play()', 'timeline.pause()', 'timeline.seek(seconds)', 'timeline.restart()', 'onTimeline', 'designed values', 'reduced motion', 'End state'])
        ok(once.indexOf(s) >= 0, 'the prompt does not say: ' + s);
      ok(once.indexOf('Delay pause') < 0, 'Once talks about the Delay pause');
      ok(once.indexOf('including where the globe is turned') < 0, 'getConfig() is still described as holding the live view');
      $('tl-mode').querySelector('input[value="loop"]').click(); await frames(2);
      const loop = await exportTab('prompt'); closeExport();
      ok(loop.indexOf('loops') >= 0 && loop.indexOf('3 seconds') >= 0, 'Loop and its Delay pause are not described');
      ok(loop.indexOf('- [ ] The timeline') >= 0, 'no check for the timeline');
    } finally { closeExport(); }
  },
  async 'templates-built-in'() {
    await fresh(false);
    const card = name => [...document.querySelectorAll('.tpl-card .tpl-open')].find(b => b.querySelector('.tpl-name').textContent === name);
    for (const name of ['Brand Reveal', 'Logo Orbit']) {
      ok(card(name), name + ' is not listed');
      card(name).click(); await wait(300);
      const c = conf(), notes = [];
      G().sanitize(c, notes);
      eq(notes, [], name + ': notes');
      ok(c.timeline.enabled && c.timeline.keyframes.length > 0, name + ' has no timeline');
      ok(shown($('tl')), name + ' did not open the drawer');
      const s = D().timeline.state();
      ok(s.state === 'playing' && s.t < 1, name + ' is not playing: ' + JSON.stringify(s));
      if (name === 'Brand Reveal') {
        eq([c.timeline.play, c.timeline.intro], ['once', 'zoomIn'], 'Brand Reveal plays'); eq(c.overlays.map(o => o.attach), ['ring'], 'Brand Reveal overlays');
        ok(c.globe.preview && c.interaction.speed <= 0.3, 'Brand Reveal rests on a slow rotation');
        await until(() => D().timeline.state().state === 'ended', 8000, 'Brand Reveal to end');
      } else {
        eq(c.timeline.play, 'loop', 'Logo Orbit plays'); eq(c.overlays.map(o => o.type + ':' + o.attach), ['logo:ring'], 'Logo Orbit overlays');
        ok(c.overlays[0].tilt !== 0, 'the ring is not tilted');
        eq(G().overlays.cleanReport(c.overlays[0].svg).removed, {}, 'the sample logo is changed by the cleaner');
        eq(G().overlays.cleanSvg(c.overlays[0].svg), c.overlays[0].svg, 'the sample logo is not already clean');
        await until(() => D().timeline.state().state === 'returning', 12000, 'Logo Orbit to loop');
        D().timeline.pause();
      }
    }
  }
});

/* ---- from the phase review ---- */
// The largest turn between two frames while fn() is false, in degrees of longitude.
async function biggestStep(m, done, ms) {
  let last = m.ctx.state().lon, most = 0;
  await until(() => { const l = m.ctx.state().lon; most = Math.max(most, Math.abs(l - last)); last = l; return done(); }, ms, 'the run to finish');
  return most;
}
Object.assign(checks, {
  async 'loop-resume-no-jump'() {
    const m = await mount(withTl([{ type: 'rotation', at: 0, dur: 3, to: { lat: 0, lon: 120 } }], { interaction: { onHover: 'stop' } }, { play: 'loop', delayPause: 0.1 }));
    try {
      await wait(1200);
      hover(m.el, true); await until(() => st(m).state === 'paused', 500, 'paused');
      await wait(200); hover(m.el, false);
      let played = 0;
      const most = await biggestStep(m, () => { if (st(m).state === 'playing') played++; return played > 6; }, 4000);
      ok(most < 6, 'the globe jumped ' + most.toFixed(1) + ' degrees in one frame when the loop played on');
    } finally { gone(m); }
  },
  async 'loop-from-no-jump'() {
    const m = await mount(withTl([{ type: 'rotation', at: 0, dur: 0.6, from: { lat: 0, lon: 150 }, to: { lat: 0, lon: 0 } }], null, { play: 'loop' }));
    try {
      await until(() => st(m).t > 0.3, 2000, 'the first pass');
      let passes = 0, was = 'playing';
      const most = await biggestStep(m, () => { const s = st(m).state; if (s === 'playing' && was === 'returning') passes++; was = s; return passes >= 1 && st(m).t > 0.2; }, 6000);
      ok(most < 40, 'the globe jumped ' + most.toFixed(1) + ' degrees in one frame as the loop began again');
    } finally { gone(m); }
  },
  async 'loop-rest-shows-overlays'() {
    const kf = [{ type: 'overlayFadeIn', target: 'a', at: 0, dur: 0.2 }, { type: 'overlayFadeOut', target: 'a', at: 0.6, dur: 0.2 }];
    const loop = await mount(withTl(kf, { overlays: [{ id: 'a', text: 'A' }] }, { play: 'loop' }), { timeline: 'manual' });
    const once = await mount(withTl(kf, { overlays: [{ id: 'a', text: 'A' }] }), { timeline: 'manual' });
    try {
      const op = m => +layerOf(m.el).querySelector('g[id$="-a"]').getAttribute('opacity');
      await frames(3);
      eq(op(loop), 1, 'a loop at rest shows its overlays'); eq(op(once), 0, 'Once rests on the state it ended in');
    } finally { gone(loop); gone(once); }
  },
  async 'light-time-now'() {
    const m = await mount(withTl([{ type: 'light', at: 0, dur: 0.4, from: { timeOfDay: { rel: -6 } }, to: { timeOfDay: 'design' } }], { light: { enabled: true, mode: 'time', now: true } }), { timeline: 'manual' });
    try {
      m.globe.timeline.seek(0); await wait(700);
      const early = m.globe.getSun().longitude;
      m.globe.timeline.seek(0.4 - 1e-6); await wait(700);
      const late = m.globe.getSun().longitude;
      near(Math.abs(((early - late) % 360 + 540) % 360 - 180), 90, 4, 'six hours is a quarter turn of the sun: ' + early + ' → ' + late);
      eq(m.globe.getConfig().light.now, true, 'the design still follows the clock');
    } finally { gone(m); }
  },
  // With the side panel hidden a selected keyframe still shows its card: the card floats over the stage, so the panel
  // stays hidden (bringing it back would move the globe). On a small screen the sheet comes back instead: see tl-small.
  async 'tl-card-reveals'() {
    await fresh(true); await intro('zoomIn');
    try {
      $('panel-hide').click(); await frames(2);
      ok($('panel').classList.contains('is-hidden'), 'the panel did not hide');
      bar(kfOf('zoom').id).click(); await frames(2);
      ok(shown($('kf-card')), 'no card');
      ok($('panel').classList.contains('is-hidden'), 'selecting a keyframe brought the hidden panel back');
    } finally { if ($('panel').classList.contains('is-hidden')) $('panel-show').click(); await frames(2); }
  },
  async 'tl-flyto-place'() {
    await fresh(true);
    document.querySelector('#tl-add [data-type="flyTo"]').click(); await frames(2);
    const card = $('kf-card'), city = () => rowOf(card, 'City').querySelector('select');
    eq(kfOf('flyTo').to, { city: 'London' }, 'a new Fly to'); ok(!rowOf(card, 'Latitude'), 'Latitude shows for a city');
    city().value = ''; city().dispatchEvent(new Event('change', { bubbles: true })); await frames(2);
    eq(kfOf('flyTo').to, { lat: conf().globe.latitude, lon: conf().globe.longitude }, 'a set place starts at the designed view');
    eq(city().value, '', 'the choice shown');
    setNum(rowOf(card, 'Latitude'), 10); await frames(2);
    eq(kfOf('flyTo').to.lat, 10, 'latitude');
    city().value = 'Tokyo'; city().dispatchEvent(new Event('change', { bubbles: true })); await frames(2);
    eq(kfOf('flyTo').to, { city: 'Tokyo' }, 'back to a city'); ok(!rowOf(card, 'Latitude'), 'Latitude shows for a city again');
  }
});

/* ---- the review's minors ---- */
Object.assign(checks, {
  async 'tl-cap-says-so'() {
    await fresh(true);
    const many = n => Array.from({ length: n }, (x, i) => ({ type: 'atmosphere', at: i * 0.1, dur: 0.1, to: { intensity: 1 } }));
    const said = () => [...document.querySelectorAll('#toasts .toast')].map(t => t.textContent).join(' | ');
    D().apply({ timeline: { enabled: true, keyframes: many(63) } }); await frames(2);
    await intro('zoomIn');                                           // needs two
    eq(kfs().length, 63, 'keyframes after an intro that does not fit'); eq(kfs().filter(k => k.group === 'intro').length, 0, 'intro keyframes');
    ok(said().indexOf('at most 64 keyframes') >= 0 && said().indexOf('1 more') >= 0, 'no message for the intro: ' + said());
    await intro('fade');                                             // needs one
    eq(kfs().length, 64, 'keyframes after an intro that fits');
    for (const t of document.querySelectorAll('#toasts .toast')) t.remove();
    bar(kfs()[5].id).click(); await frames(2);
    $('kf-card').querySelector('[data-act="duplicate"]').click(); await frames(2);
    eq(kfs().length, 64, 'keyframes after Duplicate at the cap'); ok(said().indexOf('at most 64 keyframes') >= 0, 'no message for Duplicate: ' + said());
    for (const t of document.querySelectorAll('#toasts .toast')) t.remove();
    document.querySelector('#tl-add [data-type="zoomIn"]').click(); await frames(2);
    eq(kfs().length, 64, 'keyframes after + Keyframe at the cap'); ok(said().indexOf('at most 64 keyframes') >= 0, 'no message for + Keyframe: ' + said());
  },
  async 'tl-swap-deselects'() {
    await fresh(true); await intro('zoomIn');
    const text = JSON.stringify(Object.assign(conf(), { timeline: { enabled: true, keyframes: [{ id: 'kf-1', type: 'atmosphere', at: 0, dur: 1, to: { intensity: 1 } }] } }));
    bar('kf-1').click(); await frames(2);
    eq($('kf-card').querySelector('.kf-title').textContent, 'Keyframe · Zoom in', 'selected');
    $('import-code').value = text; $('import-apply').click(); await frames(2);
    eq(kfs().map(k => k.id + ':' + k.type), ['kf-1:atmosphere'], 'the imported design');
    eq(shown($('kf-card')), false, 'the card still shows after a whole new design');
    ok(!document.querySelector('#tl .tl-bar.is-sel'), 'a bar is still selected');
  }
});

/* ---- accessibility ---- */
Object.assign(checks, {
  async 'tl-a11y'() {
    await fresh(true); await intro('zoomIn');
    const time = $('tl-time'), head = $('tl-playhead');
    ok(!time.hasAttribute('aria-label') || !!time.getAttribute('role'), 'the time readout has a label no screen reader will read');
    const d = D().timeline.state().duration;
    press(head, 'End'); await frames(2);
    near(+head.getAttribute('aria-valuenow'), d, 0.01, 'End moves the playhead to the end');
    press(head, 'Home'); await frames(2);
    near(+head.getAttribute('aria-valuenow'), 0, 0.01, 'Home moves the playhead to the start');
    const c = $('globe');
    eq(c.tabIndex, 0, 'the globe takes focus while it can be turned');
    D().apply({ interaction: { drag: false } }); await frames(2);
    eq(c.tabIndex, -1, 'with Drag off the keys do nothing, so the globe is out of the tab order');
    D().apply({ interaction: { drag: true } }); await frames(2);
    eq(c.tabIndex, 0, 'and back');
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
