// Dev-only: phase 3 browser checks, imported into the designer page from the dev server.
// run(names) -> { pass, fail: [{ name, message }] }. Browser only: no Node APIs.
import * as px from './pixels.mjs';

const G = () => window.AnimatedGlobe, O = () => window.AnimatedGlobe.overlays;
const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
const eq = (a, b, msg) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error((msg || 'values differ') + ': ' + x + ' !== ' + y); };
const near = (a, b, tol, msg) => { if (!(Math.abs(a - b) <= tol)) throw new Error((msg || 'not near') + ': ' + a + ' vs ' + b + ' (±' + tol + ')'); };
const frames = (n = 2) => new Promise(r => { const f = () => (n-- <= 0 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });

export const HOSTILE = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd" onload="window.__pwned=1" viewBox="0 0 100 100">' +
  '<script>window.__pwned = 2;</script>' +
  '<sodipodi:namedview id="nv"/>' +
  '<style>@import url(https://x/evil.css);@keyframes k{from{opacity:0}to{opacity:1}}.c{fill:red}</style>' +
  '<foreignObject width="10" height="10"><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject>' +
  '<image href="https://example.com/x.png" width="10" height="10"/>' +
  '<rect id="ok" class="c" width="10" height="10"><animate attributeName="x" to="5" dur="1s"/><set attributeName="y" to="4"/></rect>' +
  '<a href="javascript:alert(1)"><rect x="20" width="10" height="10"/></a>' +
  '<use href="https://x#y"/><use href="#ok" x="40"/>' +
  '<pattern id="p" width="2" height="2"><rect width="1" height="1"/></pattern>' +
  '</svg>';
const PLAIN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2 2h20v20H2z" fill="#09F"/></svg>';
const parse = s => new DOMParser().parseFromString(s, 'image/svg+xml');

const checks = {
  'cleaner-hostile'() {
    const r = O().cleanReport(HOSTILE), doc = parse(r.svg);
    eq(r.error, '', 'error');
    for (const t of ['script', 'foreignObject', 'animate', 'set', 'a', 'pattern']) ok(!doc.getElementsByTagName(t).length, t + ' remains');
    for (const el of doc.getElementsByTagName('*')) for (const a of el.attributes) ok(!/^on/i.test(a.name), 'attribute ' + a.name);
    ok(!r.svg.includes('javascript:') && !r.svg.includes('https://x'), 'a link remains');
    ok(doc.getElementsByTagName('rect').length >= 2, 'rects gone');
    ok([...doc.getElementsByTagName('use')].some(u => u.getAttribute('href') === '#ok'), 'internal use gone');
    eq(r.removed, { script: 1, 'event handler': 1, 'embedded content': 1, 'external link': 3, animation: 3, 'editor metadata': 1, image: 1, 'unsupported element': 1 }, 'removed');
  },
  async 'cleaner-no-exec'() {
    delete window.__pwned;
    const s = O().cleanSvg(HOSTILE), d = document.createElement('div'), img = new Image();
    d.innerHTML = s; img.src = 'data:image/svg+xml,' + encodeURIComponent(s);
    document.body.append(d, img);
    await px.wait(200);
    d.remove(); img.remove();
    eq(window.__pwned, undefined, '__pwned');
  },
  'cleaner-idempotent'() {
    for (const x of [HOSTILE, PLAIN]) { const a = O().cleanSvg(x); ok(a, 'empty'); eq(O().cleanSvg(a), a, 'second clean'); }
  },
  'cleaner-limits'() {
    eq(O().cleanReport('<svg>' + ' '.repeat(204801 - 11) + '</svg>').error, 'too large');
    eq(O().cleanReport('<html/>').error, 'not an SVG');
    eq(O().cleanReport('<svg').error, 'not an SVG');
    eq(O().cleanSvg('<svg'), '');
  },
  'cleaner-viewbox'() {
    const a = parse(O().cleanSvg('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="50"><rect width="9" height="9"/></svg>'));
    eq(a.documentElement.getAttribute('viewBox'), '0 0 100 50');
    const b = parse(O().cleanSvg('<svg xmlns="http://www.w3.org/2000/svg"><rect x="10" y="20" width="30" height="40"/></svg>'));
    eq(b.documentElement.getAttribute('viewBox'), '10 20 30 40');
  },
  'cleaner-keeps'() {
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const a = O().cleanReport('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><image href="' + png + '" width="9" height="9"/></svg>');
    ok(parse(a.svg).getElementsByTagName('image').length === 1, 'png image dropped');
    ok(a.warnings.includes("The logo holds a bitmap image, so it isn't fully vector."), 'bitmap warning');
    const b = O().cleanReport('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><text>Hi</text></svg>');
    ok(parse(b.svg).getElementsByTagName('text').length === 1, 'text dropped');
    ok(b.warnings.includes('The logo has text in it. Convert text to outlines in your editor so it looks the same everywhere.'), 'text warning');
    const c = O().cleanReport('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><filter id="f"><feImage href="#x"/><feGaussianBlur stdDeviation="2"/></filter><rect filter="url(#f)" width="9" height="9"/></svg>');
    const d = parse(c.svg);
    ok(d.getElementsByTagName('filter').length === 1 && d.getElementsByTagName('feGaussianBlur').length === 1, 'filter or blur dropped');
    ok(!d.getElementsByTagName('feImage').length, 'feImage kept');
    ok(c.warnings.includes("Its filters may look different on the globe's surface."), 'filter warning');
    eq(c.removed, { 'filter image': 1 }, 'removed');
  },
  'cleaner-cache'() {
    const proto = DOMParser.prototype, orig = proto.parseFromString;
    let n = 0;
    proto.parseFromString = function () { n++; return orig.apply(this, arguments); };
    try {
      let body = '';
      for (let i = 0; body.length < 150000; i++) body += '<path d="M' + i + ' 0h10v10h-10z" fill="#' + (100000 + i).toString(16).slice(-6) + '"/>';
      const big = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9">' + body + '</svg>';
      O().cleanSvg(big); O().cleanSvg(big);
      eq(n, 1, 'parses');
    } finally { proto.parseFromString = orig; }
  }
};

export async function run(names) {
  const out = { pass: 0, fail: [] };
  for (const name of names || Object.keys(checks)) {
    try { if (!checks[name]) throw new Error('no such check'); await checks[name](); out.pass++; }
    catch (e) { out.fail.push({ name: name, message: String(e && e.message || e) }); }
  }
  return out;
}
export { checks, ok, eq, near, frames, px };

Object.assign(checks, {
  async 'font-load'() {
    const ok1 = await O().loadFont(O().util.fontFace('inter', 600, false, {}));
    eq(ok1, true, 'loadFont');
    ok(document.fonts.check('600 12px "AG Inter"'), 'fonts.check');
  },
  async 'font-fail'() {
    let seen = 0; const h = () => seen++;
    window.addEventListener('unhandledrejection', h);
    try {
      const f = O().util.fontFace('sora', 300, false, { fontUrls: '/nope/' });
      eq(await O().loadFont(f), false, 'loadFont');
      eq(O().fontState(f.key), 'failed', 'fontState');
      await px.wait(100);
      eq(seen, 0, 'unhandled rejections');
    } finally { window.removeEventListener('unhandledrejection', h); }
  }
});

// A globe with overlays, centred in a 400 px box. Resolves { globe, el, r } once its land is drawn.
export async function mountOv(overlays, extra) {
  const m = await px.mountGlobe(Object.assign({ overlays: overlays }, extra || {}));
  await frames(2);
  return Object.assign(m, { r: m.globe.getStats().radius });
}
const layerOf = el => el.querySelector('svg[data-globe-overlays]');
const centre = (node, el) => { const a = node.getBoundingClientRect(), b = el.getBoundingClientRect(); return [a.left + a.width / 2 - b.left, a.top + a.height / 2 - b.top]; };
const gone = m => { m.globe.destroy(); m.el.remove(); };
const LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 20"><rect width="40" height="20" fill="#0AF"/></svg>';

Object.assign(checks, {
  async 'screen-place'() {
    const m = await mountOv([{ text: 'Hello', distance: 1.25, angle: 90 }]);
    try {
      const c = centre(layerOf(m.el).querySelector('text'), m.el);
      near(c[0], 200, 2, 'x'); near(c[1], 200 - 1.25 * m.r, 2, 'y');
    } finally { gone(m); }
  },
  async 'screen-layer'() {
    const m = await mountOv([{}]);
    try {
      const l = layerOf(m.el);
      ok(l, 'no layer'); eq(l.getAttribute('aria-hidden'), 'true'); eq(l.previousElementSibling, m.globe.canvas, 'sibling');
      eq(getComputedStyle(l).pointerEvents, 'none');
    } finally { gone(m); }
  },
  async 'aria'() {
    const m = await mountOv([{}]);
    try { eq(m.globe.canvas.getAttribute('aria-label'), 'Interactive globe. Connected worldwide'); } finally { gone(m); }
  },
  async 'literal-text'() {
    const m = await mountOv([{ text: '<b>&amp;</b>' }]);
    try {
      const t = layerOf(m.el).querySelector('text');
      eq(t.textContent, '<b>&amp;</b>'); ok(!layerOf(m.el).querySelector('b'), 'b element');
    } finally { gone(m); }
  },
  async 'logo-screen'() {
    const m = await mountOv([{ type: 'logo', svg: LOGO, size: 0.5, distance: 0 }]);
    try {
      const im = layerOf(m.el).querySelector('image');
      ok(im, 'no image'); near(im.getBoundingClientRect().width, 0.5 * m.r, 0.5, 'width');
      near(im.getBoundingClientRect().height, 0.25 * m.r, 0.5, 'height');
    } finally { gone(m); }
  },
  async 'two-globes'() {
    const a = await mountOv([{ text: 'A', glow: { preset: 'neon' } }]), b = await mountOv([{ text: 'B', glow: { preset: 'neon' } }]);
    try {
      const ids = m => new Set([...layerOf(m.el).querySelectorAll('[id]')].map(e => e.id));
      const ia = ids(a), ib = ids(b);
      for (const i of ia) ok(!ib.has(i), 'shared id ' + i);
      const label = b.globe.canvas.getAttribute('aria-label');
      gone(a);
      ok(!layerOf(a.el) && !document.contains(a.el), 'first layer remains');
      ok(layerOf(b.el), 'second layer gone'); eq(b.globe.canvas.getAttribute('aria-label'), label, 'label');
    } finally { gone(b); }
  },
  async 'destroy-cleans'() {
    const el = document.createElement('div'), cv = document.createElement('canvas');
    el.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:300px;z-index:9999';
    cv.style.cssText = 'width:100%;height:100%;display:block';
    cv.setAttribute('aria-label', 'My globe');
    el.append(cv); document.body.append(el);
    try {
      const g = G().create(cv, { overlays: [{ text: 'X' }] }, { maxDpr: 1 });
      await frames(3);
      eq(cv.getAttribute('aria-label'), 'My globe. X', 'label while mounted');
      ok(layerOf(el), 'no layer');
      g.destroy();
      eq(cv.getAttribute('aria-label'), 'My globe', 'label after destroy'); ok(!layerOf(el), 'layer remains');
    } finally { el.remove(); }
  },
  async 'no-rebuild-on-move'() {
    const m = await mountOv([{}]);
    try {
      const t = layerOf(m.el).querySelector('text');
      m.globe.update({ globe: { latitude: 10 } });
      await frames(2);
      ok(layerOf(m.el).querySelector('text') === t && t.isConnected, 'text was rebuilt');
    } finally { gone(m); }
  }
});

const RING = { attach: 'ring', text: 'Around the world', distance: 1.25, angle: 90, tilt: 0, follow: 'none' };
const ringStart = m => { const d = layerOf(m.el).querySelector('defs path').getAttribute('d'), p = /^M(-?[\d.]+) (-?[\d.]+)/.exec(d).map(Number);
  const k = RING_K(m); return Math.atan2(200 / k - p[2], p[1] - 200 / k) / Math.PI * 180; };
const RING_K = m => 0.12 * m.r / (0.7 * 100);
Object.assign(checks, {
  async 'ring-path'() {
    const m = await mountOv([RING]);
    try {
      const tp = layerOf(m.el).querySelector('textPath');
      ok(tp, 'no textPath');
      const path = layerOf(m.el).querySelector(tp.getAttribute('href')), k = RING_K(m);
      eq(path.getAttribute('d'), O().util.ringGeom(RING, { cx: 200 / k, cy: 200 / k, R: m.r / k, dpr: 1, H: 400 / k }, 0).d, 'd');
    } finally { gone(m); }
  },
  async 'ring-back-mask'() {
    const a = await mountOv([Object.assign({}, RING, { tilt: 60 })]);
    try {
      const c = [...layerOf(a.el).querySelectorAll('g[clip-path]')];
      eq(c.length, 2, 'clipped copies'); eq(c.map(g => g.hasAttribute('mask')), [false, true], 'masks');
    } finally { gone(a); }
    const b = await mountOv([RING]);
    try {
      eq(layerOf(b.el).querySelectorAll('g[clip-path]').length, 0, 'clipped at tilt 0'); eq(layerOf(b.el).querySelectorAll('[mask]').length, 0, 'mask at tilt 0');
      eq(layerOf(b.el).querySelectorAll('use').length, 1, 'copies at tilt 0');
    } finally { gone(b); }
  },
  async 'ring-spin'() {
    const m = await mountOv([Object.assign({}, RING, { follow: 'custom', spinSpeed: 10 })], { globe: { preview: true } });
    try {
      const a = ringStart(m); await px.wait(1000); const b = ringStart(m);
      near(((b - a) % 360 + 540) % 360 - 180, 60, 15, 'turned');
    } finally { gone(m); }
  },
  async 'ring-still'() {
    // run with reduced motion emulated
    ok(matchMedia('(prefers-reduced-motion: reduce)').matches, 'emulate reduced motion first');
    const m = await mountOv([Object.assign({}, RING, { follow: 'custom', spinSpeed: 10 })], { globe: { preview: true } });
    try {
      const d = () => layerOf(m.el).querySelector('defs path').getAttribute('d'), a = d();
      await px.wait(1000); eq(d(), a, 'd moved');
    } finally { gone(m); }
  }
});

Object.assign(checks, {
  async 'fx-thin'() {
    const m = await mountOv([{ outline: { preset: 'thin', color: '#000000' } }]);
    try {
      const t = layerOf(m.el).querySelector('text[stroke]');
      ok(t, 'no stroke copy'); near(+t.getAttribute('stroke-width'), 0.08 * +t.getAttribute('font-size'), 1e-6, 'stroke-width');
    } finally { gone(m); }
  },
  async 'fx-double'() {
    const m = await mountOv([{ outline: { preset: 'double', color: '#000000' } }]);
    try { const k = layerOf(m.el).querySelector('mask'); ok(k, 'no mask'); eq(k.querySelectorAll('text').length, 3, 'copies'); } finally { gone(m); }
  },
  async 'fx-neon'() {
    const m = await mountOv([{ glow: { preset: 'neon', color: '#FF00FF' } }]);
    try {
      const b = [...layerOf(m.el).querySelectorAll('filter feGaussianBlur')].map(e => +e.getAttribute('stdDeviation'));
      eq(b, [0.05 * 100, 0.25 * 100], 'blurs (content units, font-size 100)');
    } finally { gone(m); }
  },
  async 'fx-theme-follow'() {
    const m = await mountOv([{ fill: { kind: 'theme', color: '#FFFFFF', gradient: 'golden' } }]);
    try {
      m.globe.update({ colors: { dots: '#FF0000' } }); await frames(2);
      const t = [...layerOf(m.el).querySelectorAll('text')].pop();
      eq(t.getAttribute('fill'), '#FF0000', 'fill');
    } finally { gone(m); }
  },
  async 'fx-logo-mono'() {
    const m = await mountOv([{ type: 'logo', svg: LOGO, color: 'mono', fill: { kind: 'solid', color: '#33CC66', gradient: 'golden' } }]);
    try { const f = layerOf(m.el).querySelector('feFlood'); ok(f, 'no flood'); eq(f.getAttribute('flood-color'), '#33CC66', 'flood'); } finally { gone(m); }
  }
});

// Surface checks look at the canvas centre: the globe faces lat 0, lon 0 there, with the light off.
const SURF = { text: '█', font: 'system-sans', attach: 'surface', lat: 0, lon: 0, size: 0.6, fill: { kind: 'solid', color: '#FF0000', gradient: 'golden' } };
const VIEW0 = { globe: { latitude: 0, longitude: 0 }, light: { enabled: false } };
const rasters = () => O().stats().rasters;
async function settle(m, ms = 600) { await px.wait(ms); await frames(2); }
const red = p => p[0] > 150 && p[1] < 80;
Object.assign(checks, {
  async 'surface-pixels'() {
    const m = await mountOv([SURF], VIEW0);
    try { await settle(m); const p = await px.pixelAt(m.globe, 200, 200); ok(red(p), 'centre ' + p); } finally { gone(m); }
  },
  async 'surface-back'() {
    const m = await mountOv([SURF], VIEW0);
    try {
      await settle(m); m.globe.update({ globe: { longitude: 180 } }); await settle(m, 1500);
      const p = await px.pixelAt(m.globe, 200, 200); ok(!red(p), 'centre still red ' + p);
    } finally { gone(m); }
  },
  async 'surface-cjk'() {
    const n = rasters(), m = await mountOv([Object.assign({}, SURF, { text: '東京 🌍', font: 'inter' })], VIEW0);
    try { await settle(m); ok(rasters() > n, 'no raster'); } finally { gone(m); }
  },
  async 'surface-reraster'() {
    const m = await mountOv([SURF], Object.assign({}, VIEW0, { globe: { latitude: 0, longitude: 0, scale: 0.4 } }));
    try {
      await settle(m); const n = rasters();
      m.globe.update({ globe: { scale: 1.4 } }); await settle(m, 1500);
      eq(rasters() - n, 1, 'rasters added');
    } finally { gone(m); }
  },
  async 'surface-context-loss'() {
    const m = await mountOv([SURF], VIEW0);
    try {
      await settle(m);
      const gl = m.globe.canvas.getContext('webgl2'), ext = gl.getExtension('WEBGL_lose_context');
      ext.loseContext(); await px.wait(200); ext.restoreContext(); await settle(m, 1500);
      const p = await px.pixelAt(m.globe, 200, 200); ok(red(p), 'centre after restore ' + p);
      eq(gl.getError(), 0, 'gl error');
    } finally { gone(m); }
  },
  async 'surface-under-dom'() {
    const m = await mountOv([SURF, { text: 'Above' }], VIEW0);
    try {
      const l = layerOf(m.el);
      ok(l && l.previousElementSibling === m.globe.canvas, 'layer not after canvas');
      eq(l.querySelectorAll('text').length >= 1 && ![...l.querySelectorAll('text')].some(t => t.textContent.includes('█')), true, 'surface text in the SVG layer');
    } finally { gone(m); }
  }
});

/* ---- the designer's Overlays section (run in the designer page) ---- */
const D = () => window.GlobeDesigner;
const sec = () => [...document.querySelectorAll('#panel-body details.sec')].find(d => d.querySelector('summary span').textContent === 'Overlays');
const btnText = (root, t) => [...root.querySelectorAll('button')].find(b => b.textContent.trim() === t);
const cards = () => [...sec().querySelectorAll('.ov-card')];
const stageLayer = () => document.querySelector('#stage-frame svg[data-globe-overlays]');
const rowOf = (card, label) => [...card.querySelectorAll('.row')].find(r => { const l = r.querySelector('.row-label .lbl'); return l && l.firstChild && l.firstChild.textContent === label; });
const shown = el => !!el && !el.closest('[hidden]');
const pick = (card, aria) => { const i = card.querySelector('input[type=radio][aria-label="' + aria + '"]'); i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); };
const menu = (card, text) => { const m = card.querySelector('.tpl-more'); m.open = true; btnText(m, text).click(); };
async function fresh(list) { D().apply({ overlays: list || [] }); await frames(2); }
function fileInto(input, name, text) {
  const dt = new DataTransfer();
  dt.items.add(new File([text], name, { type: 'image/svg+xml' }));
  input.files = dt.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}
const lastToast = () => { const t = [...document.querySelectorAll('#toasts .toast span')].pop(); return t ? t.textContent : ''; };
Object.assign(checks, {
  async 'panel-add-text'() {
    await fresh();
    btnText(sec(), '+ Add text').click(); await frames(3);
    eq(cards().length, 1, 'cards'); eq(cards()[0].querySelector('.ov-name').value, 'Text 1', 'name');
    eq(sec().querySelector('.sec-state').textContent, '1', 'chip');
    ok([...stageLayer().querySelectorAll('text')].some(t => t.textContent === 'Connected worldwide'), 'stage text');
  },
  async 'panel-edit'() {
    await fresh([{}]);
    const ta = cards()[0].querySelector('textarea.ov-text');
    ta.value = 'Hello there'; ta.dispatchEvent(new Event('input', { bubbles: true })); await frames(2);
    ok([...stageLayer().querySelectorAll('text')].some(t => t.textContent === 'Hello there'), 'stage text');
  },
  async 'panel-attach-rows'() {
    await fresh([{}]);
    let c = cards()[0];
    pick(c, 'Ring'); await frames(1); c = cards()[0];
    ok(shown(rowOf(c, 'Radius')) && shown(rowOf(c, 'Tilt')) && shown(rowOf(c, 'Follow')), 'ring rows');
    ok(!shown(rowOf(c, 'Latitude')), 'latitude shown');
    eq(D().config.overlays[0].distance, 1.25, 'distance kept');
    pick(c, 'Surface'); await frames(1);
    eq(D().config.overlays[0].distance, 0.02, 'distance reset');
  },
  async 'panel-menu'() {
    await fresh([{ name: 'First' }]);
    menu(cards()[0], 'Duplicate'); await frames(1);
    eq(cards().length, 2, 'duplicate');
    menu(cards()[1], 'Move up'); await frames(1);
    const names = D().config.overlays.map(o => o.name);
    eq(names, ['First copy', 'First'], 'order');
    menu(cards()[0], 'Delete'); await frames(1);
    eq(cards().length, 1, 'deleted'); eq(lastToast(), 'First copy deleted.', 'toast');
    btnText(document.getElementById('toasts'), 'Undo').click(); await frames(1);
    eq(cards().length, 2, 'undo');
  },
  async 'panel-eye'() {
    await fresh([{ text: 'Eye test' }]);
    const eye = cards()[0].querySelector('.ov-eye');
    eq(eye.getAttribute('aria-label'), 'Hide Text', 'label');
    eye.click(); await frames(2);
    eq(D().config.overlays[0].visible, false, 'visible');
    ok(![...(stageLayer() ? stageLayer().querySelectorAll('text') : [])].some(t => t.textContent === 'Eye test'), 'still drawn');
    eq(cards()[0].querySelector('.ov-eye').getAttribute('aria-pressed'), 'true', 'pressed');
  },
  async 'panel-cap'() {
    await fresh(Array.from({ length: 12 }, () => ({})));
    ok(btnText(sec(), '+ Add text').disabled && btnText(sec(), '+ Add logo').disabled, 'buttons enabled');
    eq(btnText(sec(), '+ Add text').title, 'At most 12 overlays.');
    await fresh();
    ok(!btnText(sec(), '+ Add text').disabled, 'still disabled');
  },
  async 'panel-logo'() {
    await fresh();
    const input = sec().querySelector('input[type=file]');
    fileInto(input, 'hostile.svg', HOSTILE); await px.wait(150); await frames(1);
    eq(cards().length, 1, 'logo card'); eq(D().config.overlays[0].type, 'logo');
    ok(/^Removed: 1 script/.test(cards()[0].querySelector('.ov-report').textContent), 'report: ' + cards()[0].querySelector('.ov-report').textContent);
    fileInto(input, 'big.svg', '<svg xmlns="http://www.w3.org/2000/svg">' + ' '.repeat(250 * 1024) + '</svg>'); await px.wait(150);
    eq(cards().length, 1, 'big added'); eq(lastToast(), 'big.svg is 250 KB. A logo can be at most 200 KB.', 'toast');
    fileInto(input, 'bad.svg', '<svg'); await px.wait(150);
    eq(lastToast(), "Couldn't read bad.svg: it isn't a valid SVG.", 'bad toast');
    await fresh([{ type: 'logo', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4"/></svg>' }]);
    ok(!shown(cards()[0].querySelector('.ov-report')), 'stale report: ' + cards()[0].querySelector('.ov-report').textContent);
  },
  async 'panel-font-note'() {
    // run with **/@fontsource/fraunces* blocked by page.route
    await fresh([{}]);
    const sel = cards()[0].querySelector('select.ov-font');
    sel.value = 'fraunces'; sel.dispatchEvent(new Event('change', { bubbles: true }));
    for (let i = 0; i < 40 && !shown(cards()[0].querySelector('.ov-font-note')); i++) await px.wait(100);
    const n = cards()[0].querySelector('.ov-font-note');
    ok(shown(n), 'no note'); eq(n.textContent, "Font didn't load, so a system font stands in.");
  },
  async 'frame-align'() {
    await fresh([{ text: 'Mid', distance: 0 }]);
    D().apply({ globe: { offsetX: 0, offsetY: 0 } });
    const t = document.querySelector('#stage-tools input[aria-label="Tablet preview"]');
    t.checked = true; t.dispatchEvent(new Event('change', { bubbles: true }));
    await px.wait(400); await frames(2);
    try {
      const cv = D().globe.canvas.getBoundingClientRect(), tx = [...stageLayer().querySelectorAll('text')].pop().getBoundingClientRect();
      ok(document.getElementById('stage').classList.contains('is-framed'), 'not framed');
      near(tx.left + tx.width / 2, cv.left + cv.width / 2, 2, 'x'); near(tx.top + tx.height / 2, cv.top + cv.height / 2, 2, 'y');
    } finally {
      const f = document.querySelector('#stage-tools input[aria-label="Fill preview"]');
      f.checked = true; f.dispatchEvent(new Event('change', { bubbles: true }));
    }
  },
  async 'panel-hint'() {
    await fresh([{ size: 0.2 }]); await px.wait(500);
    const hint = () => rowOf(cards()[0], 'Size').querySelector('.hint').textContent, want = () => '≈ ' + Math.round(0.2 * D().globe.getStats().radius) + ' px';
    eq(hint(), want(), 'fill');
    const dev = v => { const i = document.querySelector('#stage-tools input[aria-label="' + v + ' preview"]'); i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); };
    const before = hint();
    dev('Mobile'); await px.wait(600);
    try { eq(hint(), want(), 'mobile'); ok(hint() !== before, 'radius did not change: ' + before); } finally { dev('Fill'); await px.wait(500); }
  }
});

/* ---- logos in the link and in opened templates (designer page) ---- */
const LOGO4 = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4" fill="#f80"/></svg>';
const linkData = () => window.GlobeLib.decodeLink(location.hash) || {};
const toastsWith = t => [...document.querySelectorAll('#toasts .toast span')].filter(s => s.textContent === t).length;
Object.assign(checks, {
  async 'link-no-logo'() {
    const msg = "Logos aren't kept in the link. Save a template to keep them.";
    await fresh([{ type: 'logo', svg: LOGO4 }, { text: 'Kept' }]); await px.wait(700);
    ok(location.hash.length > 3, 'no link');
    const d = linkData();
    ok(JSON.stringify(d).indexOf('<svg') < 0, 'svg in link');
    eq(d.overlays.length, 2, 'overlays in link'); eq(d.overlays[1].text, 'Kept');
    ok(toastsWith(msg) <= 1, 'toast count');
    const seen = toastsWith(msg);
    D().apply({ overlays: [{ type: 'logo', svg: LOGO4, size: 0.3 }] }); await px.wait(700);
    eq(toastsWith(msg), seen, 'toast repeated');
    // what a reload from that link shows
    await fresh(window.GlobeLib.decodeLink(location.hash).overlays);
    ok(shown([...cards()[0].querySelectorAll('.note')].find(n => n.textContent === 'Logo missing. Choose the SVG again.')), 'missing note');
  },
  async 'open-template-svg'() {
    const input = [...document.querySelectorAll('input[type=file]')].find(i => /\.json/.test(i.accept));
    ok(/\.svg/.test(input.accept), 'accept: ' + input.accept);
    const cfg = { meta: { name: 'Logo pack' }, overlays: [{ type: 'logo', svg: { file: 'logo-pack.logo-1.svg' } }, { type: 'logo', svg: { file: 'logo-pack.logo-2.svg' } }] };
    const dt = new DataTransfer();
    dt.items.add(new File([JSON.stringify(cfg)], 'logo-pack.config.json', { type: 'application/json' }));
    dt.items.add(new File([LOGO4], 'logo-pack.logo-1.svg', { type: 'image/svg+xml' }));
    input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }));
    await px.wait(300); await frames(2);
    const ov = D().config.overlays;
    eq(ov.length, 2); ok(ov[0].svg.indexOf('<rect') >= 0, 'logo 1 joined'); eq(ov[1].svg, '', 'logo 2');
    eq(lastToast(), "logo-pack.logo-2.svg wasn't among the files, so that logo is missing.");
    ok(shown([...cards()[1].querySelectorAll('.note')].find(n => n.textContent === 'Logo missing. Choose the SVG again.')), 'missing note');
    ok(!shown([...cards()[0].querySelectorAll('.note')].find(n => n.textContent === 'Logo missing. Choose the SVG again.')), 'note on a present logo');
  }
});

/* ---- exports (designer page, through the export dialog) ---- */
async function exportTab(id, setup) {
  const dlg = document.getElementById('dlg-export');
  if (!dlg.open) document.getElementById('btn-export').click();
  if (setup) await setup();
  document.querySelector('#export-tabs [data-id="' + id + '"]').click();
  const code = document.getElementById('export-code');
  let last = null;
  for (let i = 0; i < 100; i++) { await px.wait(50); if (code.value && code.value === last) break; last = code.value; }
  return code.value;
}
function closeExport() { const d = document.getElementById('dlg-export'); if (d.open) d.close(); const o = document.getElementById('export-offline'); if (o.checked) { o.checked = false; o.dispatchEvent(new Event('change')); } }
// The overlays block's text: inline in dist/, or the file its src names in the split source page.
const moduleText = async () => { const el = document.getElementById('globe-overlays'), src = el.getAttribute('src'); return src ? (await fetch(src)).text() : el.textContent; };
const strippedModule = async () => window.GlobeLib.stripComments((await moduleText()).replace(/^\s+|\s+$/g, '') + '\n').length;
Object.assign(checks, {
  async 'export-module'() {
    try {
      await fresh([]); closeExport();
      const bare = await exportTab('engine'); closeExport();
      ok(bare.indexOf("name: 'overlays'") < 0, 'module in a plain export');
      await fresh([{ text: 'Hi' }]);
      const withOv = await exportTab('engine');
      ok(withOv.indexOf("name: 'overlays'") >= 0, 'module missing');
      near(withOv.length - bare.length, (await strippedModule()) + 1, 2, 'module length');
    } finally { closeExport(); }
  },
  async 'export-prompt'() {
    try {
      await fresh([{ text: 'Hello' }, { type: 'logo', svg: LOGO4 }]);
      const p = await exportTab('prompt');
      for (const s of ['## Overlays', 'font-src', 'cleaned SVG text', '| `fontUrls` |', '| `fontData` |', '- [ ] Every overlay shows: Hello, a logo.',
        'This design has 2 overlays. The engine draws them itself']) ok(p.indexOf(s) >= 0, 'prompt lacks ' + s);
      ok(p.indexOf('## Overlays') > p.indexOf('## Coastline data') && p.indexOf('## Overlays') < p.indexOf('## The design'), 'section place');
      closeExport(); await fresh([]);
      ok((await exportTab('prompt')).indexOf('## Overlays') < 0, 'overlays section without overlays');
    } finally { closeExport(); }
  },
  async 'export-offline-fonts'() {
    try {
      await fresh([{ text: 'Offline', font: 'inter', weight: 600 }]);
      const t = await exportTab('page', async () => { const o = document.getElementById('export-offline'); o.checked = true; o.dispatchEvent(new Event('change')); });
      ok(t.indexOf('data:font/woff2;base64,') >= 0, 'no font data'); ok(t.indexOf('fontData: FONTS') >= 0, 'no fontData option');
      ok(t.indexOf('const LAND') >= 0, 'no land');
      ok(document.getElementById('export-offline').parentNode.textContent === 'Build the coastline data and fonts into the page, so it also works with no network. This makes the file much larger.', 'label');
    } finally { closeExport(); }
  },
  async 'export-font-fail'() {
    // run with **/@fontsource/inter*/** aborted by page.route
    try {
      await fresh([{ text: 'Offline', font: 'inter', weight: 600 }]);
      const t = await exportTab('page', async () => { const o = document.getElementById('export-offline'); o.checked = true; o.dispatchEvent(new Event('change')); });
      ok(t.indexOf('data:font/woff2') < 0, 'font data despite failure'); ok(t.indexOf('const LAND') >= 0, 'land dropped');
      ok(toastsWith('A font did not download, so the page will load fonts from the network instead.') === 1, 'toast');
    } finally { closeExport(); }
  },
  async 'export-page-runs'() {
    let fr;
    try {
      await fresh([{ text: 'Runs here', font: 'inter', weight: 600, distance: 0 }]);
      const t = await exportTab('page'); closeExport();
      const spy = '<script>window.__log=[];for(const k of ["error","warn"]){const f=console[k];console[k]=function(){window.__log.push(k+": "+[].join.call(arguments," "));return f.apply(console,arguments);};}window.addEventListener("error",e=>window.__log.push("error: "+e.message));</' + 'script>';
      fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:800px;height:600px;border:0;z-index:99';
      fr.srcdoc = t.replace('<head>', '<head>' + spy);
      document.body.append(fr);
      const w = () => fr.contentWindow;
      let found = false;
      for (let i = 0; i < 60 && !found; i++) { await px.wait(100); const d = fr.contentDocument; found = !!d && [...d.querySelectorAll('svg[data-globe-overlays] text')].some(x => x.textContent === 'Runs here'); }
      ok(found, 'overlay text missing');
      const loaded = () => [...w().document.fonts].some(f => f.family.replace(/"/g, '') === 'AG Inter' && f.status === 'loaded' && f.weight === '600');
      for (let i = 0; i < 40 && !loaded(); i++) await px.wait(100);
      ok(loaded() && w().document.fonts.check('600 12px "AG Inter"'), 'font not loaded');
      eq(w().__log.slice(), [], 'console');
    } finally { if (fr) fr.remove(); }
  }
});

/* ---- phase 3 sweep (spec 12), designer page ---- */
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, key) => (o[key] = x[key], o), {}) : x));
export const DESIGN4 = [
  { name: 'Screen neon', text: 'Neon title', distance: 1.4, angle: 120, glow: { preset: 'neon', color: '#00E5FF' } },
  { name: 'Ring', attach: 'ring', text: 'Around the world', tilt: 50, follow: 'custom', spinSpeed: 0.5, repeat: true },
  { name: 'Surface', attach: 'surface', text: 'Equator', lat: 10, lon: 20, distance: 0.02, fill: { kind: 'gradient', gradient: 'golden' } },
  { type: 'logo', name: 'Mark', svg: LOGO4, color: 'mono', outline: { preset: 'thin', color: '#000000' }, distance: 1.5, angle: 30, size: 0.25 }
];
const noMeta = c => { const x = JSON.parse(JSON.stringify(c)); delete x.meta; return x; };
// A stored (uncompressed) zip from this designer, back into File objects.
function unzip(buf) {
  const v = new DataView(buf), out = [], dec = new TextDecoder();
  for (let p = 0; v.getUint32(p, true) === 0x04034b50;) {
    const size = v.getUint32(p + 18, true), nlen = v.getUint16(p + 26, true), xlen = v.getUint16(p + 28, true);
    const name = dec.decode(new Uint8Array(buf, p + 30, nlen)), data = new Uint8Array(buf, p + 30 + nlen + xlen, size);
    out.push(new File([data.slice()], name.split('/').pop()));
    p += 30 + nlen + xlen + size;
  }
  return out;
}
Object.assign(checks, {
  async 'rt-copy'() {
    await fresh(DESIGN4); await px.wait(300);
    const before = D().globe.getConfig(), text = JSON.stringify(before, null, 2);   // what Copy config JSON copies
    await fresh([]);
    document.getElementById('btn-import').click();
    document.getElementById('import-code').value = text;
    document.getElementById('import-apply').click(); await px.wait(500);
    eq(canon(D().globe.getConfig()), canon(before), 'import');
  },
  async 'rt-link-save'() {
    await fresh(DESIGN4); await px.wait(800);
    const c = D().globe.getConfig();
    for (const o of c.overlays) if (o.type === 'logo') o.svg = '';
    sessionStorage.setItem('rt-link', canon(c));
  },
  async 'rt-link-after'() {
    // run after a reload of the page rt-link-save left
    const want = sessionStorage.getItem('rt-link');
    ok(want, 'run rt-link-save first');
    await px.wait(300);
    eq(canon(D().globe.getConfig()), want, 'after reload');
    sessionStorage.removeItem('rt-link');
  },
  async 'rt-template'() {
    // run with window.showDirectoryPicker removed before the page loads, so templates fall back to zips
    const openIn = [...document.querySelectorAll('input[type=file]')].find(i => /\.json/.test(i.accept));
    await fresh(DESIGN4); await px.wait(300);
    const before = noMeta(D().globe.getConfig());
    const blobs = [], orig = URL.createObjectURL;
    URL.createObjectURL = b => { blobs.push(b); return orig.call(URL, b); };
    try {
      btnText(document, 'Save template').click(); await px.wait(100);
      document.getElementById('tpl-name').value = 'Round trip';
      document.getElementById('tpl-save').click();
      for (let i = 0; i < 50 && !blobs.some(b => b.type === 'application/zip'); i++) await px.wait(100);
    } finally { URL.createObjectURL = orig; }
    const z = blobs.find(b => b.type === 'application/zip');
    ok(z, 'no zip downloaded');
    const files = unzip(await z.arrayBuffer());
    eq(files.map(f => f.name).filter(n => /\.(json|svg)$/.test(n)).sort(), ['round-trip.config.json', 'round-trip.logo-1.svg'], 'zip files');
    await fresh([]);
    const dt = new DataTransfer();
    for (const f of files) dt.items.add(f);
    openIn.files = dt.files; openIn.dispatchEvent(new Event('change', { bubbles: true }));
    await px.wait(600);
    eq(canon(noMeta(D().globe.getConfig())), canon(before), 'template');
  },
  async 'hostile-e2e'() {
    let fr;
    delete window.__pwned;
    try {
      await fresh([]);
      fileInto(sec().querySelector('input[type=file]'), 'hostile.svg', HOSTILE); await px.wait(300);
      const t = await exportTab('page'); closeExport();
      const cfgText = t.slice(t.indexOf('const CONFIG = '), t.indexOf('const globe = '));
      ok(cfgText.indexOf('"type": "logo"') >= 0, 'no logo in export');
      for (const bad of ['<script', 'onload', 'foreignObject', '<animate', '<set ', 'javascript:', 'https://x', 'https://example.com', 'sodipodi', '@import', '@keyframes', '<pattern', 'window.__pwned'])
        ok(cfgText.indexOf(bad) < 0, 'export keeps ' + bad);
      fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:600px;height:400px;border:0;z-index:99';
      fr.srcdoc = t; document.body.append(fr);
      let drawn = false;
      for (let i = 0; i < 50 && !drawn; i++) { await px.wait(100); const d = fr.contentDocument; drawn = !!d && !!d.querySelector('svg[data-globe-overlays] svg, svg[data-globe-overlays] use, svg[data-globe-overlays] g'); }
      ok(drawn, 'logo not drawn');
      await px.wait(300);
      eq(fr.contentWindow.__pwned, undefined, 'page __pwned'); eq(window.__pwned, undefined, 'designer __pwned');
    } finally { if (fr) fr.remove(); }
  },
  async 'sweep-still'() {
    // run with reduced motion emulated
    ok(matchMedia('(prefers-reduced-motion: reduce)').matches, 'emulate reduced motion first');
    await fresh([DESIGN4[1]]); D().apply({ globe: { preview: true } }); await px.wait(300);
    const d = () => stageLayer().querySelector('defs path').getAttribute('d'), a = d();
    await px.wait(2000);
    eq(d(), a, 'ring path moved');
  }
});

/* ---- final review fixes ---- */
const beacons = () => performance.getEntriesByType('resource').filter(e => /beacon-/.test(e.name)).map(e => e.name);
Object.assign(checks, {
  async 'cleaner-css-escape'() {
    // C1: no viewBox, so the cleaner measures; its CSS must never reach the page or fetch anything
    const tag = Date.now();
    const evil = '<svg xmlns="http://www.w3.org/2000/svg" width="10em"><style>' +
      'body{background-image:image-set("/beacon-set-' + tag + '.png" 1x)} html{outline:3px solid red} ' +
      '@supports (display:grid){svg{background:url(/beacon-sup-' + tag + '.png)}} @namespace x url(/beacon-ns-' + tag + ');' +
      '.k{fill:#0af}</style><rect class="k" width="10" height="10" style="filter:u\\72l(/beacon-inl-' + tag + '.svg#f)"/></svg>';
    // every piece with an escape in it goes: an escape can spell @import or url( past every other check
    const escaped = '<svg xmlns="http://www.w3.org/2000/svg" width="10em"><style>@\\69mport "/beacon-imp-' + tag + '.css"; ' +
      'rect{fill:u\\72l(/beacon-esc-' + tag + '.svg#x)} .k{fill:#0af}</style><rect class="k" width="10" height="10"/></svg>';
    const seen = [];
    const mo = new MutationObserver(() => { seen.push(getComputedStyle(document.documentElement).outlineStyle); });
    mo.observe(document.body, { childList: true });
    const r = O().cleanReport(evil), e = O().cleanReport(escaped);
    mo.disconnect();
    await px.wait(400);
    eq(beacons().filter(n => n.indexOf(String(tag)) >= 0), [], 'requests');
    ok(!seen.includes('solid'), 'page styled while measuring');
    for (const s of [r.svg, e.svg]) for (const bad of ['image-set', '\\', '@supports', '@namespace', '@', 'beacon']) ok(s.indexOf(bad) < 0, 'kept ' + bad + ': ' + s);
    ok(r.svg.indexOf('.k{fill:#0af}') >= 0, 'plain rule dropped: ' + r.svg);
    ok(e.svg.indexOf('.k{fill:#0af}') >= 0, 'plain rule beside the escapes dropped: ' + e.svg);
    ok(Object.keys(r.removed).length > 0 && Object.keys(e.removed).length > 0, 'nothing reported');
  },
  'cleaner-quoted-refs'() {
    // I1: internal references written with quotes are kept, and not reported
    const r = O().cleanReport('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><defs><linearGradient id="g"><stop offset="0" stop-color="#f00"/></linearGradient></defs>' +
      '<rect width="9" height="9" style="fill:url(\'#g\')"/><rect width="9" height="9" fill="url(&quot;#g&quot;)"/><rect width="9" height="9" fill="url( \'https://x/y#g\' )"/></svg>');
    const d = parse(r.svg), rects = d.getElementsByTagName('rect');
    ok(/url\('#g'\)/.test(rects[0].getAttribute('style') || ''), 'quoted style ref dropped: ' + r.svg);
    eq(rects[1].getAttribute('fill'), 'url("#g")', 'quoted fill ref');
    eq(rects[2].getAttribute('fill'), null, 'outside ref kept');
    eq(r.removed, { 'external link': 1 }, 'report');
  },
  async 'place-no-rebuild'() {
    // I2: placement-only edits move the overlay; they don't rebuild it or draw its raster again
    const m = await mountOv([{ id: 'a', text: 'Stay' }, Object.assign({ id: 's' }, SURF)], VIEW0);
    try {
      await settle(m);
      const g = layerOf(m.el).querySelector('g[id$="-a"]'), r0 = O().stats().rasters;
      for (let i = 1; i <= 10; i++) {
        m.globe.update({ overlays: [{ id: 'a', text: 'Stay', opacity: 1 - i / 20, angle: 90 + i, distance: 1.2 + i / 100, rotation: i, size: 0.12 + i / 200 },
          Object.assign({ id: 's' }, SURF, { lat: i, lon: -i, opacity: 1 - i / 20, rotation: i })] });
        await frames(1);
      }
      await settle(m);
      ok(layerOf(m.el).querySelector('g[id$="-a"]') === g && g.isConnected, 'screen overlay rebuilt');
      eq(g.getAttribute('opacity'), '0.5', 'opacity not applied');
      ok(/rotate\(-10\)/.test(g.getAttribute('transform')), 'rotation not applied: ' + g.getAttribute('transform'));
      eq(O().stats().rasters - r0, 0, 'surface rasters');
      for (let i = 1; i <= 10; i++) { m.globe.update({ overlays: [{ id: 'a', text: 'Stay' }, Object.assign({ id: 's' }, SURF, { size: 0.6 + i * 0.12 })] }); await frames(1); }
      await settle(m, 800);
      ok(O().stats().rasters - r0 <= 1, 'size drag rasters ' + (O().stats().rasters - r0));
    } finally { gone(m); }
  },
  async 'surface-raster-while-lost'() {
    // M2: a new Surface overlay whose raster finishes while the context is lost shows once it is restored
    const m = await mountOv([{ id: 't', text: 'x' }], VIEW0);
    try {
      await settle(m);
      const gl = m.globe.canvas.getContext('webgl2'), ext = gl.getExtension('WEBGL_lose_context');
      // a web font not yet used on this page, so the raster waits on the network and finishes while the context is lost
      ok(O().fontState(O().util.fontFace('bebas-neue', 400, false, {}).key) === 'loading', 'run on a fresh page');
      m.globe.update({ overlays: [{ id: 't', text: 'x' }, Object.assign({ id: 's' }, SURF, { font: 'bebas-neue', weight: 400 })] });
      await frames(1);
      ext.loseContext();
      await px.wait(600);
      ext.restoreContext(); await settle(m, 1200);
      const p = await px.pixelAt(m.globe, 200, 200); ok(red(p), 'centre after restore ' + p);
    } finally { gone(m); }
  }
});

/* ---- refinements after the final review ---- */
const SVG9 = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9">';
Object.assign(checks, {
  'cleaner-nested-css'() {
    // a declaration that sits beside a nested rule is checked like any other
    const r = O().cleanReport(SVG9 + '<style>rect{fill:red;background-image:url(/beacon-nest.png);g{stroke:blue}} .k{fill:#0af}</style><rect class="k" width="9" height="9"/></svg>');
    ok(r.svg.indexOf('beacon') < 0, 'outside url kept: ' + r.svg);
    ok(r.svg.indexOf('.k{fill:#0af}') >= 0 && r.svg.indexOf('fill:red') >= 0 && r.svg.indexOf('stroke:blue') >= 0, 'plain declarations dropped: ' + r.svg);
    eq(r.removed, { 'external link': 1 }, 'report');
    // and so is one in a last block that was never closed, which a browser closes at the end of the sheet
    const open = O().cleanReport(SVG9 + '<style>.k{fill:#0af} rect{filter:url(/beacon-open.svg#f)</style><rect class="k" width="9" height="9"/></svg>');
    ok(open.svg.indexOf('beacon') < 0, 'outside url kept in an open block: ' + open.svg);
    eq(open.removed, { 'external link': 1 }, 'open block report');
  },
  'cleaner-measure-alone'() {
    // the copy that is measured is out of reach of the page's own CSS
    const st = document.createElement('style');
    st.textContent = 'svg rect{display:none}';
    document.head.append(st);
    try {
      const r = O().cleanReport('<svg xmlns="http://www.w3.org/2000/svg" width="10em"><rect x="2" y="3" width="30" height="12"/><!-- measure-alone --></svg>');
      eq(parse(r.svg).documentElement.getAttribute('viewBox'), '2 3 30 12', 'viewBox');
    } finally { st.remove(); }
  },
  'cleaner-root-size'() {
    // a logo's box is its viewBox: the root's own size and fit are dropped once, so every mode draws it alike
    const root = s => parse(O().cleanReport(s).svg).documentElement, attrs = (el, names) => names.map(n => el.getAttribute(n));
    const a = root('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="50" preserveAspectRatio="none" viewBox="0 0 100 100"><rect width="100" height="100"/></svg>');
    eq(attrs(a, ['viewBox', 'width', 'height', 'preserveAspectRatio']), ['0 0 100 100', null, null, null], 'root with a viewBox');
    const b = root('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20"/><!-- root-size --></svg>');
    eq(attrs(b, ['viewBox', 'width', 'height']), ['0 0 40 20', null, null], 'root sized by width and height');
  },
  async 'panel-hint-scale'() {
    // the size hint follows the globe's radius when Scale changes, not only when the box does
    await fresh([{ text: 'Hint', size: 0.2 }]); await px.wait(500);
    const scale = D().config.globe.scale, hint = () => cards()[0].querySelector('.hint[data-ov]').textContent;
    try {
      const before = hint();
      D().apply({ globe: { scale: scale * 0.6 } }); await px.wait(700);
      eq(hint(), '≈ ' + Math.round(0.2 * D().globe.getStats().radius) + ' px', 'hint');
      ok(hint() !== before, 'radius did not change: ' + before);
    } finally { D().apply({ globe: { scale: scale } }); await px.wait(300); }
  },
  'cleaner-split-style'() {
    // a stylesheet is judged as one text, however its nodes are split
    const r = O().cleanReport(SVG9 + '<style>rect{fill:u<![CDATA[rl(/beacon-cdata.svg#a)]]>} circle{fill:u<!-- x -->rl(/beacon-comment.svg#a)} .k{fill:#0af}</style><rect class="k" width="9" height="9"/></svg>');
    ok(r.svg.indexOf('beacon') < 0, 'outside url kept: ' + r.svg);
    ok(r.svg.indexOf('.k{fill:#0af}') >= 0, 'plain rule dropped: ' + r.svg);
    eq(r.removed, { 'external link': 2 }, 'report');
  },
  'cleaner-plain-names'() {
    // ids and classes that only look like CSS functions stay, and so do internal references written with spaces
    const r = O().cleanReport(SVG9 + '<defs><linearGradient id="cross-fade"><stop offset="0" stop-color="#f00"/></linearGradient></defs>' +
      '<rect class="image-set" width="9" height="9" fill="url( \'#cross-fade\' )"/><rect width="9" height="9" style="fill:url( &quot;#cross-fade&quot; )"/></svg>');
    const d = parse(r.svg), rects = d.getElementsByTagName('rect');
    eq(r.removed, {}, 'report');
    eq(d.getElementsByTagName('linearGradient')[0].getAttribute('id'), 'cross-fade', 'id');
    eq(rects[0].getAttribute('class'), 'image-set', 'class');
    eq(rects[0].getAttribute('fill'), 'url( \'#cross-fade\' )', 'fill');
    ok(/url\( "#cross-fade" \)/.test(rects[1].getAttribute('style') || ''), 'style reference dropped: ' + r.svg);
  },
  'cleaner-style-labels'() {
    // the report says what was removed: only @import and @font-face reach outside
    const r = O().cleanReport(SVG9 + '<style>@charset "utf-8"; @supports (display:grid){.a{fill:red}} @font-face{font-family:x;src:url(data:font/woff2;base64,AA)} ' +
      '.k{fill:#0af} .m{font-family:"A\\ B";stroke:#000}</style><rect class="k" width="9" height="9" font-family="A\\ B"/></svg>');
    eq(r.removed, { 'external link': 1, 'unsupported style': 4 }, 'report');
    ok(r.svg.indexOf('\\') < 0 && r.svg.indexOf('@') < 0, 'kept an escape or an at-rule: ' + r.svg);
    ok(r.svg.indexOf('.k{fill:#0af}') >= 0 && r.svg.indexOf('stroke:#000') >= 0, 'plain declarations dropped: ' + r.svg);
    eq(O().summary(r.removed), 'Removed: 1 external link, 4 unsupported styles.', 'summary');
  },
  'cleaner-cache-recent'() {
    // a logo in use stays cached however many others are tried after it
    const mk = i => SVG9 + '<rect width="' + i + '" height="9"/></svg>', r1 = O().cleanReport(mk(1001));
    for (let i = 0; i < 40; i++) { O().cleanReport(mk(2000 + i)); ok(O().cleanReport(mk(1001)) === r1, 'cleaned again after ' + (i + 1) + ' other logos'); }
  },
  async 'look-own-colors'() {
    // a theme colour an overlay doesn't use leaves it alone; one it uses repaints it
    const m = await mountOv([{ id: 'a', text: 'Solid' }, { id: 'b', text: 'Theme', fill: { kind: 'theme' } }, Object.assign({ id: 's' }, SURF)], VIEW0);
    try {
      await settle(m);
      const g = id => layerOf(m.el).querySelector('g[id$="-' + id + '"]'), a = g('a'), b = g('b'), n = rasters();
      m.globe.update({ colors: { dots: '#12AB34', light: '#445566', glowInner: '#778899' }, globe: { backside: 0.3 } });
      await settle(m, 400);
      ok(g('a') === a && a.isConnected, 'solid text rebuilt');
      eq(rasters() - n, 0, 'surface rasters');
      ok(g('b') !== b, 'theme text not rebuilt');
      eq(g('b').querySelector('text').getAttribute('fill').toUpperCase(), '#12AB34', 'theme fill');
    } finally { gone(m); }
  },
  async 'ring-backside-live'() {
    // the part of a tilted ring behind the globe takes the Backside setting in place, without the ring being rebuilt
    const m = await mountOv([{ id: 'r', text: 'Around', attach: 'ring', tilt: 50 }], VIEW0);
    try {
      await settle(m);
      const g = layerOf(m.el).querySelector('g[id$="-r"]'), shade = () => layerOf(m.el).querySelector('mask circle').getAttribute('fill');
      for (const b of [0.3, 0.8]) {
        m.globe.update({ globe: { backside: b } });
        await settle(m, 300);
        const lv = Math.round(255 * m.globe.getConfig().globe.backside);
        eq(shade(), 'rgb(' + lv + ',' + lv + ',' + lv + ')', 'shade at ' + b);
      }
      ok(layerOf(m.el).querySelector('g[id$="-r"]') === g && g.isConnected, 'ring rebuilt');
    } finally { gone(m); }
  },
  async 'ring-no-refill'() {
    // a repeated ring's text is laid out for the ring's shape, not again whenever the globe's radius changes
    const m = await mountOv([Object.assign({}, RING, { id: 'r', repeat: true, font: 'system-sans' })]);
    try {
      await frames(3);
      const tp = layerOf(m.el).querySelector('textPath'), node = tp.firstChild;
      for (let i = 1; i <= 40; i++) { m.globe.update({ globe: { scale: 0.8 - i * 0.0113 } }); await frames(1); }
      ok(tp.isConnected && tp.firstChild === node, 'text laid out again');
    } finally { gone(m); }
  },
  async 'layer-quiet'() {
    // a change elsewhere in the config writes nothing to the overlay layer, and a turning ring writes only its path
    const m = await mountOv([{ id: 'a', text: 'Quiet' }, Object.assign({}, RING, { id: 'r', tilt: 40, font: 'system-sans' })], VIEW0);
    try {
      await frames(3);
      const recs = [], mo = new MutationObserver(l => { for (const r of l) recs.push(r.target.localName + (r.attributeName ? '@' + r.attributeName : ' children')); });
      mo.observe(layerOf(m.el), { attributes: true, subtree: true, childList: true });
      m.globe.update({ light: { ambient: 0.31 } });
      await frames(3);
      eq([...new Set(recs.splice(0))], [], 'writes after an unrelated change');
      m.globe.update({ overlays: [{ id: 'a', text: 'Quiet' }, Object.assign({}, RING, { id: 'r', tilt: 40, font: 'system-sans', follow: 'custom', spinSpeed: 3 })] });
      await frames(2); recs.length = 0;
      await frames(6);
      mo.disconnect();
      eq([...new Set(recs)], ['path@d'], 'writes while the ring turns');
    } finally { gone(m); }
  },
  async 'export-fonts-together'() {
    // the offline page's downloads run side by side, not one after another
    const real = window.fetch;
    let fonts = 0, most = 0, land = 0;
    window.fetch = function (url) {
      const font = /\.woff2$/.test(String(url));
      if (font) most = Math.max(most, ++fonts); else if (/land-/.test(String(url))) land++;
      const p = real.apply(this, arguments);
      // a font counts as downloading until its bytes are read, which is when the next one used to start
      if (font) return p.then(res => { const read = res.arrayBuffer.bind(res); res.arrayBuffer = () => read().finally(() => { fonts--; }); return res; });
      return p;
    };
    try {
      await fresh([{ text: 'One', font: 'jetbrains-mono', weight: 500 }, { text: 'Two', font: 'playfair-display', weight: 700 }]);
      const t = await exportTab('page', async () => { const o = document.getElementById('export-offline'); o.checked = true; o.dispatchEvent(new Event('change')); });
      eq((t.match(/data:font\/woff2/g) || []).length, 2, 'fonts in the page');
      eq(most, 2, 'fonts downloading at once');
      ok(land <= 1, 'coastline downloaded ' + land + ' times');
    } finally { window.fetch = real; closeExport(); }
  },
  async 'panel-menu-outside'() {
    // a card's menu closes on a click anywhere else, as the template cards' menus do
    await fresh([{ name: 'First' }]);
    const m = cards()[0].querySelector('.tpl-more');
    m.open = true;
    m.querySelector('.tpl-menu').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    ok(m.open, 'closed by a click inside it');
    document.getElementById('panel-body').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    ok(!m.open, 'still open after a click outside');
  },
  async 'surface-size-live'() {
    // a Surface overlay's Size applies at once, by scaling the texture it already has
    const SQ = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#f00"/></svg>';
    const logo = size => [{ id: 's', type: 'logo', svg: SQ, attach: 'surface', distance: 0, lat: 0, lon: 0, size: size }];
    const m = await mountOv(logo(0.4), VIEW0);
    try {
      await settle(m);
      const x = Math.round(200 + 0.23 * m.r), n = rasters();   // the square's edge is 0.196 radii out at size 0.4, 0.265 at 0.55
      ok(red(await px.pixelAt(m.globe, 200, 200)), 'centre not drawn');
      ok(!red(await px.pixelAt(m.globe, x, 200)), 'already that wide at 0.4');
      m.globe.update({ overlays: logo(0.55) });
      await settle(m, 400);
      ok(red(await px.pixelAt(m.globe, x, 200)), 'size not applied');
      eq(rasters() - n, 0, 'rasters');                        // 1.375x is inside the 1.5x band, so nothing is drawn again
    } finally { gone(m); }
  },
  async 'label-restored'() {
    // a canvas with no label of its own stops reading an overlay's text once that overlay is hidden
    const el = document.createElement('div'), cv = document.createElement('canvas');
    el.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;width:200px;height:200px';
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    el.append(cv); document.body.append(el);
    const globe = G().create(cv, Object.assign({}, px.BASE, { overlays: [{ id: 'a', text: 'Hello' }] }), { maxDpr: 1 });
    try {
      await frames(2);
      eq(cv.getAttribute('aria-label'), 'Hello', 'label with the overlay');
      globe.update({ overlays: [{ id: 'a', text: 'Hello', visible: false }] });
      await frames(2);
      eq(cv.getAttribute('aria-label'), null, 'label after hiding');
    } finally { globe.destroy(); el.remove(); }
  }
});
