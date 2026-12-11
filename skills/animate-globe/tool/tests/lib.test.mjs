import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBlock, blockText, loadSource } from './load.mjs';
import { FakeDir } from './fake-dir.mjs';
import vm from 'node:vm';
import { SCRIPTS, inline, readText } from '../tools/sources.mjs';

// The whole designer as one page, the way dist/animated-globe.html carries it.
const HTML = inline(readText('index.html'));

const L = loadBlock('globe-lib', 'GlobeLib', ['globe-engine']);
const G = loadBlock('globe-engine', 'AnimatedGlobe');
const plain = v => JSON.parse(JSON.stringify(v));

test('link round-trips, including arrays and unicode', () => {
  const d = { globe: { scale: 1.2 }, meta: { name: 'Café' }, overlays: [{ id: 'ov-1' }] };
  assert.deepEqual(plain(L.decodeLink(L.encodeLink(d))), d);
  assert.equal(L.encodeLink({}), '');
  assert.equal(L.decodeLink('#c=%%%'), null);
  assert.equal(L.decodeLink(''), null);
});
test('diffConfig compares arrays by value', () => {
  const a = { overlays: [{ id: 'x' }], globe: { scale: 1 } }, b = { overlays: [{ id: 'x' }], globe: { scale: 1 } };
  assert.deepEqual(plain(L.diffConfig(a, b)), {});
  assert.deepEqual(plain(L.diffConfig({ overlays: [{ id: 'y' }], globe: { scale: 1 } }, b)), { overlays: [{ id: 'y' }] });
  assert.deepEqual(plain(L.diffConfig({ overlays: [{ id: 'x' }], globe: { scale: 2 } }, b)), { globe: { scale: 2 } });
});
test('a v1 link still loads', () => {
  const v1 = L.encodeLink({ globe: { oceanTransparent: true, scale: 1.1 } });
  const c = G.sanitize(L.decodeLink(v1));
  assert.equal(c.ocean.mode, 'clear');
  assert.equal(c.globe.scale, 1.1);
});
test('slugify', () => {
  assert.equal(L.slugify('Night Lights'), 'night-lights');
  assert.equal(L.slugify('  Café — Noir!  '), 'cafe-noir');
  assert.equal(L.slugify('!!!'), 'template');
  assert.equal(L.slugify('日本'), 'template');
  assert.equal(L.slugify('a'.repeat(39) + ' b'), 'a'.repeat(39));
});
test('save, list and overwrite guard', async () => {
  const root = new FakeDir(), s = L.templateStore(root), c = G.sanitize({ globe: { scale: 1.1 } });
  assert.deepEqual(plain(await s.save(c, 'Night Lights', null, { overwrite: false })), { status: 'saved', slug: 'night-lights' });
  assert.deepEqual(plain(await s.save(c, 'night-lights', null, { overwrite: false })), { status: 'exists', slug: 'night-lights' });
  const { items, errors } = await s.list();
  assert.equal(items.length, 1);
  assert.equal(items[0].name, 'Night Lights');
  assert.equal(items[0].config.globe.scale, 1.1);
  assert.deepEqual([...errors], []);
  assert.ok(root.has('templates/night-lights/night-lights.config.json'));
});
test('overwrite replaces, and a preview is written beside the config', async () => {
  const root = new FakeDir(), s = L.templateStore(root);
  await s.save(G.sanitize({}), 'Night Lights', null, { overwrite: false });
  const png = new Uint8Array([137, 80, 78, 71]).buffer;
  assert.equal((await s.save(G.sanitize({ globe: { scale: 1.4 } }), 'Night Lights', { arrayBuffer: async () => png }, { overwrite: true })).status, 'saved');
  const { items } = await s.list();
  assert.equal(items[0].config.globe.scale, 1.4);
  assert.ok(root.has('templates/night-lights/night-lights.preview.png'));
  assert.ok(items[0].preview);
});
test('a corrupt template is reported, the rest still list', async () => {
  const root = new FakeDir(), s = L.templateStore(root);
  await s.save(G.sanitize({}), 'Good', null, { overwrite: false });
  root.put('templates/broken/broken.config.json', '{ nope');
  root.put('templates/empty-folder/readme.txt', 'no config here');
  const { items, errors } = await s.list();
  assert.deepEqual(plain(items.map(i => i.slug)), ['good']);
  assert.deepEqual(plain(errors.map(e => e.slug)), ['broken']);
});
test('list on a folder with no templates yet', async () => {
  const { items, errors } = await L.templateStore(new FakeDir()).list();
  assert.equal(items.length + errors.length, 0);
});
test('rename moves files to the new prefix', async () => {
  const root = new FakeDir(), s = L.templateStore(root);
  await s.save(G.sanitize({}), 'Old', null, { overwrite: false });
  assert.deepEqual(plain(await s.rename('old', 'New Name')), { status: 'saved', slug: 'new-name' });
  assert.ok(root.has('templates/new-name/new-name.config.json'));
  assert.equal(root.has('templates/old/old.config.json'), false);
  assert.equal((await s.list()).items[0].name, 'New Name');
});
test('rename and duplicate refuse a name that is taken', async () => {
  const root = new FakeDir(), s = L.templateStore(root);
  await s.save(G.sanitize({}), 'One', null, { overwrite: false });
  await s.save(G.sanitize({}), 'Two', null, { overwrite: false });
  assert.equal((await s.rename('one', 'two')).status, 'exists');
  assert.equal((await s.duplicate('one', 'Two')).status, 'exists');
  assert.equal((await s.duplicate('one', 'One copy')).status, 'saved');
  assert.deepEqual(plain((await s.list()).items.map(i => i.slug).sort()), ['one', 'one-copy', 'two']);
});
test('duplicate onto its own name is refused, rename to a new letter case is not', async () => {
  const root = new FakeDir(), s = L.templateStore(root);
  await s.save(G.sanitize({}), 'Dusk', null, { overwrite: false });
  assert.equal((await s.duplicate('dusk', 'dusk')).status, 'exists');
  assert.deepEqual(plain(await s.rename('dusk', 'DUSK')), { status: 'saved', slug: 'dusk' });
  assert.equal((await s.list()).items[0].name, 'DUSK');
});
test('a folder that is gone is reported, not listed as empty', async () => {
  const gone = () => { throw Object.assign(new Error('gone'), { name: 'NotFoundError' }); };
  const dead = { kind: 'directory', name: 'x', getDirectoryHandle: async () => gone(), getFileHandle: async () => gone(), removeEntry: async () => gone(),
    values() { return { [Symbol.asyncIterator]() { return this; }, next: async () => gone() }; } };
  const s = L.templateStore(dead);
  await assert.rejects(s.list(), { name: 'NotFoundError' });
  await assert.rejects(s.readThemes(), { name: 'NotFoundError' });
});
test('an overwrite that fails to write keeps the saved template', async () => {
  const root = new FakeDir(), s = L.templateStore(root);
  await s.save(G.sanitize({ globe: { scale: 1.1 } }), 'Keep', null, { overwrite: false });
  const real = FakeDir.prototype.getFileHandle;
  FakeDir.prototype.getFileHandle = async function (name, o) {
    if (name === 'keep.config.json' && o && o.create) throw Object.assign(new Error('disk full'), { name: 'QuotaExceededError' });
    return real.call(this, name, o);
  };
  try { await assert.rejects(s.save(G.sanitize({ globe: { scale: 1.4 } }), 'Keep', null, { overwrite: true })); }
  finally { FakeDir.prototype.getFileHandle = real; }
  const { items } = await s.list();
  assert.equal(items.length, 1);
  assert.equal(items[0].config.globe.scale, 1.1);
});
test('an overwrite without a preview drops the stale preview but keeps other files', async () => {
  const root = new FakeDir(), s = L.templateStore(root);
  await s.save(G.sanitize({}), 'Keep', { arrayBuffer: async () => new Uint8Array([1]).buffer }, { overwrite: false });
  root.put('templates/keep/notes.txt', 'mine');
  await s.save(G.sanitize({}), 'Keep', null, { overwrite: true });
  assert.equal(root.has('templates/keep/keep.preview.png'), false);
  assert.ok(root.has('templates/keep/notes.txt'));
});
test('only the folder holding the designer\'s index.html counts as the project folder', async () => {
  const project = new FakeDir('animated.globe');
  project.put('index.html', '<html><script id="globe-engine"></script><script id="globe-app">(function(){})()</script></html>');
  assert.equal(await L.isDesignerFolder(project), true);
  const split = new FakeDir('tool');
  split.put('index.html', '<html><script id="globe-app" src="src/designer/globe-app.js"></script></html>');
  assert.equal(await L.isDesignerFolder(split), true);
  const templates = new FakeDir('templates');
  assert.equal(await L.isDesignerFolder(templates), false);
  const otherSite = new FakeDir('site');
  otherSite.put('index.html', '<html><body>another page</body></html>');
  assert.equal(await L.isDesignerFolder(otherSite), false);
  const kit = new FakeDir('animated-globe-kit');
  kit.put('globe.html', '<script id="globe-app">');
  assert.equal(await L.isDesignerFolder(kit), false);
});
test('remove deletes the folder', async () => {
  const root = new FakeDir(), s = L.templateStore(root);
  await s.save(G.sanitize({}), 'Gone', null, { overwrite: false });
  await s.remove('gone');
  assert.equal(root.has('templates/gone/gone.config.json'), false);
});
test('themes file round-trips and tolerates junk', async () => {
  const root = new FakeDir(), s = L.templateStore(root);
  assert.deepEqual([...await s.readThemes()], []);
  await s.writeThemes([{ id: 'Mine', name: 'Mine', colors: { background: '#000000' } }]);
  assert.equal((await s.readThemes())[0].name, 'Mine');
  root.put('templates/_themes.json', 'garbage');
  assert.deepEqual([...await s.readThemes()], []);
});
test('stripComments removes comments and nothing else', () => {
  const src = [
    '/*! banner */',
    '// whole line',
    '  const a = 1; // trailing',
    "const s = 'http://x.y/*not*/', t = 'it\\'s // kept', d = \"// no\";",
    'const g = `uniform float x; // glsl kept\n${ b /* inner */ }`;',
    'const r = /\\/\\/[*/]+/g, q = (a) / 2 / 1;',
    '/* block',
    '   over lines */',
    '',
    'end();'
  ].join('\n');
  assert.equal(L.stripComments(src), [
    '/*! banner */',
    '  const a = 1;',
    "const s = 'http://x.y/*not*/', t = 'it\\'s // kept', d = \"// no\";",
    'const g = `uniform float x; // glsl kept\n${ b  }`;',
    'const r = /\\/\\/[*/]+/g, q = (a) / 2 / 1;',
    '',
    'end();'
  ].join('\n'));
});
test('stripComments keeps tokens apart and reads / after ++, --, if (…) and }', () => {
  const s = L.stripComments;
  assert.equal(s('a/*x*/b\n'), 'a b\n');
  assert.equal(s('i++ / 2 // half\n'), 'i++ / 2\n');
  assert.equal(s('n-- / 2 // half\n'), 'n-- / 2\n');
  assert.equal(s('if (ok) /[//]/.test(t)\n'), 'if (ok) /[//]/.test(t)\n');
  assert.equal(s('{}\n/[/*]/.test(t)\n'), '{}\n/[/*]/.test(t)\n');
  assert.equal(s('a = (b) / 2 // c\n'), 'a = (b) / 2\n');          // after an ordinary ")" it is still division
});
test('every block strips to code that compiles, and stripping twice changes nothing', () => {
  const ids = Object.keys(SCRIPTS);
  assert.ok(ids.length >= 4);
  for (const id of ids) {
    const once = L.stripComments(blockText(id));
    assert.doesNotThrow(() => new vm.Script(once), id);
    assert.equal(L.stripComments(once), once, id);
  }
});
test('the stripped engine still runs, keeps its shaders and fits the size budget', () => {
  const out = L.stripComments(blockText('globe-engine'));
  assert.ok(out.trim().startsWith('/*! Animated Globe'));
  assert.ok(out.includes('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json'));
  assert.ok(out.includes('// soft glint on the water'));          // a GLSL comment inside a template literal
  assert.equal(out.includes('Every setting lives in this one object'), false);
  const H = loadSource(out, 'AnimatedGlobe');
  assert.deepEqual(plain(H.sanitize({})), plain(G.sanitize({})));
  assert.deepEqual(plain(H.GRADIENTS), plain(G.GRADIENTS));
  assert.ok(out.trim().length + 1 <= 116600, 'stripped engine is ' + (out.trim().length + 1) + ' chars');
});
test('wrapperCss covers the three shapes', () => {
  assert.equal(L.wrapperCss(G.sanitize({})), 'width: 100%; height: 100vh');
  assert.equal(L.wrapperCss(G.sanitize({ container: { width: 'fixed', widthPx: 960, height: 'fixed', heightPx: 600, radius: 12 } })),
    'width: 960px; height: 600px; border-radius: 12px; overflow: hidden');
  assert.equal(L.wrapperCss(G.sanitize({ container: { height: 'aspect', aspect: 1.7778, radius: 12 }, globe: { backgroundTransparent: true } })),
    'width: 100%; aspect-ratio: 1.7778');
});

/* ---- logos in links and templates ---- */
test('stripLogos removes only logo svg', () => {
  const r = L.stripLogos({ overlays: [{ type: 'logo', svg: '<svg/>' }, { type: 'text', text: 'a' }] });
  assert.equal(r.dropped, true); assert.equal('svg' in r.obj.overlays[0], false); assert.equal(r.obj.overlays[1].text, 'a');
  assert.equal(L.stripLogos({ globe: { scale: 1 } }).dropped, false);
  assert.equal(L.stripLogos({ overlays: [{ type: 'logo', svg: '' }] }).dropped, false);
});
test('splitLogos and joinLogos round-trip, and report a missing file', async () => {
  const c = { overlays: [{ type: 'logo', svg: '<svg>1</svg>' }, { type: 'text' }, { type: 'logo', svg: '<svg>2</svg>' }, { type: 'logo', svg: '' }] };
  const s = L.splitLogos(c, 'night');
  assert.deepEqual([...s.files.map(f => f.name)], ['night.logo-1.svg', 'night.logo-2.svg']);
  assert.deepEqual(plain(s.config.overlays[2].svg), { file: 'night.logo-2.svg' });
  assert.equal(c.overlays[0].svg, '<svg>1</svg>', 'input untouched');
  const files = Object.fromEntries(s.files.map(f => [f.name, f.text]));
  const j = await L.joinLogos(s.config, async n => files[n] ?? null);
  assert.deepEqual([...j.data.overlays.map(o => o.svg ?? null)], ['<svg>1</svg>', null, '<svg>2</svg>', '']);
  assert.deepEqual([...j.missing], []);
  const k = await L.joinLogos(s.config, async () => null);
  assert.deepEqual([...k.missing], ['night.logo-1.svg', 'night.logo-2.svg']);
  const odd = await L.joinLogos({ overlays: [{ type: 'logo', svg: 42 }] }, async () => null);
  assert.equal(odd.data.overlays[0].svg, '');
  assert.deepEqual(plain((await L.joinLogos({ globe: {} }, async () => null)).data), { globe: {} });
});
test('templateFiles lists a template\'s text files: its logos, then the config that points at them', () => {
  const c = { globe: { scale: 1 }, overlays: [{ type: 'logo', svg: '<svg>1</svg>' }, { type: 'text' }] };
  const files = L.templateFiles(c, 'night', { name: 'Night', savedAt: '2026-12-09T00:00:00.000Z' });
  assert.deepEqual([...files.map(f => f.name)], ['night.logo-1.svg', 'night.config.json']);
  assert.equal(files[0].text, '<svg>1</svg>');
  const saved = JSON.parse(files[1].text);
  assert.deepEqual(saved.meta, { name: 'Night', savedAt: '2026-12-09T00:00:00.000Z' });
  assert.deepEqual(saved.overlays[0].svg, { file: 'night.logo-1.svg' });
  assert.equal(files[1].text.endsWith('}\n'), true, 'ends with a newline');
  assert.equal('meta' in c, false, 'input untouched');
});
test('templates write logo files, read them back, and drop stale ones', async () => {
  const ctx = vm.createContext({ console, TextEncoder, TextDecoder, atob, btoa, Blob, structuredClone });
  ctx.window = ctx;
  vm.runInContext(blockText('globe-engine'), ctx);
  vm.runInContext(blockText('globe-lib'), ctx);
  const AG = ctx.AnimatedGlobe, Lb = ctx.GlobeLib;
  AG.use({ name: 'pass', init() { return {}; }, cleanSvg: s => s });
  const a = '<svg viewBox="0 0 1 1"><rect/></svg>', b = '<svg viewBox="0 0 2 2"><circle/></svg>';
  const root = new FakeDir(), s = Lb.templateStore(root);
  const two = AG.sanitize({ overlays: [{ type: 'logo', svg: a }, { type: 'text' }, { type: 'logo', svg: b }] });
  await s.save(two, 'Night', null, { overwrite: false });
  assert.ok(root.has('templates/night/night.logo-1.svg') && root.has('templates/night/night.logo-2.svg'));
  const saved = JSON.parse(await (await (await (await (await root.getDirectoryHandle('templates')).getDirectoryHandle('night')).getFileHandle('night.config.json')).getFile()).text());
  assert.deepEqual(saved.overlays[2].svg, { file: 'night.logo-2.svg' });
  const { items } = await s.list();
  assert.equal(items[0].config.overlays[0].svg, a); assert.equal(items[0].config.overlays[2].svg, b);
  await s.save(AG.sanitize({ overlays: [{ type: 'logo', svg: a }] }), 'Night', null, { overwrite: true });
  assert.ok(root.has('templates/night/night.logo-1.svg'));
  assert.equal(root.has('templates/night/night.logo-2.svg'), false);
  const dup = await s.duplicate('night', 'Night copy');
  assert.equal(dup.status, 'saved'); assert.ok(root.has('templates/night-copy/night-copy.logo-1.svg'));
});

/* ---- phase 4: intros and the drawer's helpers ---- */
test('every intro is a valid group of keyframes that ends on the design', () => {
  const ids = ['fade', 'zoomIn', 'zoomOut', 'slideLeft', 'slideRight', 'slideTop', 'slideBottom', 'rise', 'spinUp', 'drawOn', 'sunrise', 'flyTo', 'arcBurst',
    'drawLine', 'drawSpiral', 'drawStipple', 'drawSweep', 'drawPoles', 'drawRipple', 'drawScatter'];
  const longest = id => ({ drawLine: 4, drawSpiral: 3, drawStipple: 3 })[id] || 2.5;                     // a draw takes its time
  assert.deepEqual([...L.INTROS.map(i => i.id)], ids);
  assert.equal(L.INTROS.find(i => i.id === 'zoomIn').name, 'Zoom in'); assert.equal(L.INTROS.find(i => i.id === 'slideLeft').name, 'Slide in left');
  for (const mode of [{}, { container: { position: 'fixed' } }, { light: { mode: 'time' } }]) {
    const design = G.sanitize(mode);
    for (const id of ids) {
      const ks = plain(L.introKeyframes(id, design)), notes = [];
      assert.ok(ks.length >= 1, id);
      const clean = plain(G.sanitize({ timeline: { keyframes: ks } }, notes).timeline.keyframes);
      assert.deepEqual(notes, [], id + ': ' + notes.join(' | '));
      assert.deepEqual(clean.map(k => { const c = Object.assign({}, k); delete c.id; return c; }), ks.map(k => Object.assign({}, G.KEYFRAME, k)), id + ' is unchanged by sanitize');
      const last = {};
      for (const k of ks) { assert.equal(k.group, 'intro', id); assert.ok(k.at >= 0 && k.at + (k.dur || 0) <= longest(id) + 1e-9, id + ' runs past ' + longest(id) + ' s'); last[k.type] = k; }
      // a draw's style is a name, not a value that can follow the design
      for (const type in last) for (const key in last[type].to) if (type !== 'draw' || key !== 'style') assert.equal(last[type].to[key], 'design', id + ' ' + type + '.' + key);
    }
  }
  assert.deepEqual(plain(L.introKeyframes('none', G.sanitize({}))), []); assert.deepEqual(plain(L.introKeyframes('nope', G.sanitize({}))), []);
});
test('draw intros: one draw keyframe each, in its style', () => {
  const LD = loadBlock('globe-draw', 'AnimatedGlobe', ['globe-engine']);
  assert.deepEqual([...L.DRAW_STYLES.map(s => s[0])], [...LD.draw.STYLES]);
  assert.deepEqual([...L.DRAW_STYLES.map(s => s[1])], ['Single line', 'Spiral', 'Stipple', 'Sweep', 'Pole to pole', 'Ripple', 'Scatter']);
  const want = { drawLine: ['line', 4, 'easeInOut'], drawSpiral: ['spiral', 3, 'easeInOut'], drawStipple: ['stipple', 3, 'easeOut'], drawSweep: ['sweep', 2.5, 'easeInOut'],
    drawPoles: ['poles', 2.5, 'easeInOut'], drawRipple: ['ripple', 2.5, 'easeOut'], drawScatter: ['scatter', 2.5, 'linear'] };
  for (const id in want) {
    const ks = plain(L.introKeyframes(id, G.sanitize({}))), d = ks.filter(k => k.type === 'draw');
    assert.equal(d.length, 1, id);
    assert.deepEqual([d[0].from.style, d[0].to.style, d[0].dur, d[0].ease, d[0].from.amount, d[0].to.amount, d[0].at], [want[id][0], want[id][0], want[id][1], want[id][2], 0, 'design', 0], id);
    assert.deepEqual(ks.map(k => k.type), ['draw', 'markers', 'arcs'], id);
    assert.ok(ks[1].at > want[id][1] * 0.8 && ks[1].at < want[id][1] * 0.9, id + ': markers come on near the end');
    assert.equal(ks[2].at, want[id][1], id + ': arcs start when the draw is done');
    assert.equal(L.INTROS.find(i => i.id === id).name, 'Draw: ' + L.DRAW_STYLES.find(s => s[0] === want[id][0])[1]);
  }
  assert.equal(L.KEYFRAME_NAMES.draw, 'Draw');
  const c = G.sanitize(G.util.merge(G.util.clone(G.sanitize({})), plain(L.applyIntro(G.sanitize({}), 'drawSweep'))));
  assert.equal(c.timeline.intro, 'drawSweep'); assert.equal(c.timeline.enabled, true);
});
test('applyIntro replaces the intro group and keeps hand-made keyframes', () => {
  const c0 = G.sanitize({ timeline: { keyframes: [{ type: 'atmosphere', at: 3, to: { intensity: 2 } }] } });
  const c1 = G.sanitize(G.util.merge(G.util.clone(c0), plain(L.applyIntro(c0, 'zoomIn'))));
  assert.equal(c1.timeline.enabled, true); assert.equal(c1.timeline.intro, 'zoomIn');
  assert.deepEqual([...new Set(c1.timeline.keyframes.filter(k => k.group === 'intro').map(k => k.type))].sort(), ['opacity', 'zoom']);
  const c2 = G.sanitize(G.util.merge(G.util.clone(c1), plain(L.applyIntro(c1, 'fade'))));
  assert.deepEqual([...c2.timeline.keyframes].map(k => k.type + ':' + k.group), ['opacity:intro', 'atmosphere:']);
  assert.equal(c2.timeline.intro, 'fade');
  const c3 = G.sanitize(G.util.merge(G.util.clone(c2), plain(L.applyIntro(c2, 'none'))));
  assert.deepEqual([...c3.timeline.keyframes].map(k => k.type), ['atmosphere']); assert.equal(c3.timeline.intro, 'none'); assert.equal(c3.timeline.enabled, true);
  const empty = plain(L.applyIntro(G.sanitize({ timeline: { enabled: true, intro: 'fade', keyframes: L.introKeyframes('fade', G.sanitize({})) } }), 'none'));
  assert.equal(empty.timeline.enabled, false, 'no keyframes left: the timeline is off');
  assert.equal(plain(L.applyIntro(c0, 'sunrise')).light.enabled, true, 'Sunrise sweep turns the sun on');
  assert.equal('light' in plain(L.applyIntro(c0, 'fade')), false);
});
test('deleting a Draw intro\'s draw keyframe takes the whole intro, and nothing else does', () => {
  const hand = [{ type: 'draw', at: 5, to: { amount: 1, style: 'line' } }, { type: 'atmosphere', at: 3, to: { intensity: 2 } }];
  const withIntro = id => { const c0 = G.sanitize({ timeline: { keyframes: hand } }); return G.sanitize(G.util.merge(G.util.clone(c0), plain(L.applyIntro(c0, id)))); };
  const gone = (c, type, group) => { const k = c.timeline.keyframes.find(x => x.type === type && x.group === group); return plain(L.keyframesToDelete(c.timeline, k.id)).map(x => x.type + ':' + x.group); };
  const draws = L.INTROS.map(i => i.id).filter(id => /^draw[A-Z]/.test(id) && id !== 'drawOn');
  assert.equal(draws.length, 7);
  for (const id of draws) {
    const c = withIntro(id);
    assert.deepEqual(gone(c, 'draw', 'intro'), ['draw:intro', 'markers:intro', 'arcs:intro'], id + ': the draw takes its markers and arcs');
    assert.deepEqual(gone(c, 'markers', 'intro'), ['markers:intro'], id + ': its markers go alone');
    assert.deepEqual(gone(c, 'arcs', 'intro'), ['arcs:intro'], id + ': its arcs go alone');
    assert.deepEqual(gone(c, 'draw', ''), ['draw:'], id + ': a hand-made draw goes alone');
    assert.deepEqual(gone(c, 'atmosphere', ''), ['atmosphere:'], id + ': a hand-made keyframe goes alone');
  }
  // the other intros' keyframes go one at a time, as before
  assert.deepEqual(gone(withIntro('drawOn'), 'landReveal', 'intro'), ['landReveal:intro']);
  assert.deepEqual(gone(withIntro('zoomIn'), 'zoom', 'intro'), ['zoom:intro']);
  assert.deepEqual(plain(L.keyframesToDelete(withIntro('drawSpiral').timeline, 'no-such-id')), []);
});
test('lanes: one per type in use, then one per overlay with keyframes', () => {
  const c = G.sanitize({ overlays: [{ id: 'a', name: 'Title' }, { id: 'b', name: 'Mark' }, { id: 'c', name: 'Idle' }], timeline: { keyframes: [
    { type: 'opacity', at: 0 }, { type: 'overlayFadeIn', target: 'b', at: 1 }, { type: 'zoom', at: 0 }, { type: 'overlayStop', target: 'a', at: 2 }, { type: 'zoom', at: 3 }, { type: 'overlayBegin', target: 'b', at: 0 }] } });
  const ls = plain(L.lanes(c.timeline, c.overlays));
  assert.deepEqual(ls.map(l => [l.key, l.label, l.items.length]), [['zoom', 'Zoom', 2], ['opacity', 'Opacity', 1], ['overlay:a', 'Title', 1], ['overlay:b', 'Mark', 2]]);
  assert.deepEqual(ls[3].items.map(k => k.at), [0, 1], 'items in time order');
  assert.equal(L.KEYFRAME_NAMES.flyTo, 'Fly to'); assert.equal(L.KEYFRAME_NAMES.overlayFadeOut, 'Fade out');
  assert.deepEqual(Object.keys(L.KEYFRAME_NAMES).sort(), Object.keys(G.KEYFRAME_KEYS).sort());
});
test('Zoom in and Zoom out: two menu choices, one zoom type, named by direction', () => {
  const LT = loadBlock('globe-lib', 'GlobeLib', ['globe-engine', 'globe-timeline']);
  const choices = plain(LT.KEYFRAME_CHOICES);
  assert.deepEqual(choices.filter(c => c.type === 'zoom').map(c => [c.id, c.name]), [['zoomIn', 'Zoom in'], ['zoomOut', 'Zoom out']]);
  assert.ok(choices.find(c => c.id === 'zoomIn').factor > 1 && choices.find(c => c.id === 'zoomOut').factor < 1);
  assert.equal(choices.some(c => c.id === 'zoom'), false, 'no plain Zoom choice');
  assert.deepEqual(choices.filter(c => c.type !== 'zoom').map(c => c.id), Object.keys(LT.KEYFRAME_NAMES).filter(t => t !== 'zoom'), 'every other type, in order');
  // a design at scale 1: the intro grows from 0.3x (in), a pulse to 1.2 (in), back with no from (out, from 1.2), a hold, and absolute values
  const d = G.sanitize({ globe: { scale: 1 }, timeline: { enabled: true, keyframes: [
    { type: 'zoom', at: 0, dur: 2, from: { scale: { rel: 0.3 } }, to: { scale: 'design' } },
    { type: 'zoom', at: 3, dur: 1, to: { scale: 1.2 } },
    { type: 'zoom', at: 5, dur: 1, to: { scale: 'design' } },
    { type: 'zoom', at: 7, dur: 1, to: { scale: 'design' } },
    { type: 'zoom', at: 9, dur: 0, from: { scale: 2 }, to: { scale: 0.5 } },
    { type: 'opacity', at: 0, dur: 1, from: { opacity: 0 }, to: { opacity: 'design' } }] } });
  const ks = d.timeline.keyframes, name = k => LT.keyframeName(k, d);
  assert.deepEqual([...ks.map(name)], ['Zoom in', 'Zoom in', 'Zoom out', 'Zoom', 'Zoom out', 'Opacity']);
  assert.equal(LT.zoomStart(ks[2], d), 1.2, 'a zoom with no from starts where the one before left the globe');
  assert.equal(LT.zoomStart(ks[4], d), 2, 'its own from wins');
  assert.equal(LT.keyframeName(ks[0]), 'Zoom', 'with no design to measure against, the type name');
  // a zoom out at the same time as, but listed after, a zoom in does not see it
  const same = G.sanitize({ globe: { scale: 1 }, timeline: { enabled: true, keyframes: [{ type: 'zoom', at: 1, dur: 1, to: { scale: 0.5 } }, { type: 'zoom', at: 1, dur: 1, to: { scale: 2 } }] } });
  assert.deepEqual([...same.timeline.keyframes.map(k => LT.keyframeName(k, same))], ['Zoom out', 'Zoom in']);
});
test('snapTime', () => {
  assert.equal(L.snapTime(1.234), 1.2); assert.equal(L.snapTime(1.234, true), 1.23); assert.equal(L.snapTime(-1), 0); assert.equal(L.snapTime(0.05), 0.1); assert.equal(L.snapTime(700), 600);
});
test('the stripped timeline block runs on the stripped engine and carries no comments', () => {
  const out = L.stripComments(blockText('globe-timeline'));
  for (const phrase of ['Places a Fly to keyframe can name', 'Evaluation: pure', 'Before the first frame', 'Timeline module:']) assert.equal(out.includes(phrase), false, phrase);
  const H = loadSource(L.stripComments(blockText('globe-engine')) + '\n' + out, 'AnimatedGlobe');
  assert.ok(H.modules().includes('timeline'));
  const d = H.sanitize({ globe: { scale: 0.8 }, timeline: { enabled: true, keyframes: L.introKeyframes('zoomIn', H.sanitize({})) } });
  assert.ok(Math.abs(H.timeline.util.stateAt(d.timeline, d, 0).values['globe.scale'] - 0.24) < 1e-9);
  assert.ok(out.length < 18000, 'stripped timeline module is ' + out.length + ' chars');
});
test('the stripped flare module runs on the stripped engine and fits its size cap', () => {
  const out = L.stripComments(blockText('globe-flare'));
  const H = loadSource(L.stripComments(blockText('globe-engine')) + '\n' + out, 'AnimatedGlobe');
  assert.ok(H.modules().includes('flare'));
  assert.equal(H.flare.util.signals(H.sanitize({}).flare, 3, 0, null).gain, 1);
  assert.ok(out.length <= 16000, 'stripped flare module is ' + out.length + ' chars');
});
test('the Config JSON export no longer claims to always hold the live view', () => {
  assert.equal(HTML.includes('plus where the globe is turned right now'), false);
});
test('flare colors and themes: old designs keep their theme, explicit choices are kept', () => {
  const D = plain(G.sanitize({}).colors), cyber = Object.assign({}, D, { dots: '#5CF2FF', flare: '#00D8FF', flareInner: '#B8F8FF' }), mono = Object.assign({}, D);
  const old13 = Object.assign({}, D, { dots: '#5CF2FF' });                    // sanitized from a design saved before: the two are the defaults
  const themes = [{ id: 'mono', colors: mono }, { id: 'cyber', colors: cyber }];
  const fill = (raw, c) => plain(L.fillFlareColors(raw, c, themes));
  assert.deepEqual(plain(L.FLARE_COLORS), ['flare', 'flareInner']);
  assert.deepEqual(fill({ theme: 'cyber', colors: { dots: '#5CF2FF' } }, old13), cyber, 'named and matching: the theme gives them');
  assert.deepEqual(fill({ colors: { dots: '#5CF2FF' } }, old13), cyber, 'no name: any theme that matches');
  assert.deepEqual(fill({ theme: 'custom', colors: { dots: '#5CF2FF' } }, old13), old13, 'named custom: left alone');
  assert.deepEqual(fill({ theme: 'cyber', colors: { dots: '#5CF2FF', flare: '#123456' } }, Object.assign({}, old13, { flare: '#123456' })).flare, '#123456', 'a color the design gave is kept');
  assert.deepEqual(fill({ theme: 'cyber', colors: { dots: '#5CF2FF', flare: '#123456' } }, Object.assign({}, old13, { flare: '#123456' })).flareInner, '#B8F8FF', 'and the one it did not give still comes from the theme');
  assert.deepEqual(fill({ theme: 'cyber', colors: { dots: '#000000' } }, Object.assign({}, D, { dots: '#000000' })).flare, D.flare, 'not matching: the defaults');
  assert.deepEqual(fill({ theme: 'gone', colors: { dots: '#5CF2FF' } }, old13), old13, 'a theme that no longer exists: left alone');
  assert.deepEqual(fill(null, D), D); assert.deepEqual(fill({}, D), D);
  const before = plain(old13); L.fillFlareColors({ theme: 'cyber', colors: { dots: '#5CF2FF' } }, old13, themes);
  assert.deepEqual(old13, before, 'the colors given are not changed: a new object comes back');
  const keys = Object.keys(D), saved13 = Object.assign({}, cyber); delete saved13.flare; delete saved13.flareInner;
  assert.equal(L.sameColors(saved13, Object.assign({}, cyber, { flare: '#ABCDEF' }), keys), true, 'a 13-color theme matches whatever the flare is');
  assert.equal(L.sameColors(Object.assign({}, cyber, { flare: '#ABCDEF' }), saved13, keys), true, 'whichever side lacks it');
  assert.equal(L.sameColors(cyber, Object.assign({}, cyber, { flare: '#ABCDEF' }), keys), false);
  assert.equal(L.sameColors(saved13, Object.assign({}, cyber, { dots: '#000000' }), keys), false);
  const noDots = Object.assign({}, cyber); delete noDots.dots;
  assert.equal(L.sameColors(noDots, cyber, keys), false, 'only a flare color may be missing');
  assert.deepEqual(fill({ colors: { dots: '#5CF2FF' } }, old13, [{ id: 'old', colors: saved13 }].concat(themes)), cyber, 'a 13-color theme that matches gives nothing, and the search goes on');
});
test('a template from before the flare reads back without flare colors, so the designer can give it its theme\'s', async () => {
  const root = new FakeDir(), s = L.templateStore(root), old = G.sanitize({}), now = G.sanitize({ colors: { flare: '#123456' } });
  delete old.colors.flare; delete old.colors.flareInner;                     // the file a template saved before this change has
  await s.save(old, 'Old', null, { overwrite: false });
  await s.save(now, 'Now', null, { overwrite: false });
  await s.duplicate('old', 'Old copy');
  const by = {}; for (const i of (await s.list()).items) by[i.slug] = plain(i.config.colors);
  assert.equal('flare' in by.old, false); assert.equal('flareInner' in by.old, false);
  assert.equal(by.old.dots, old.colors.dots, 'every other color is filled as before');
  assert.equal(Object.keys(by.old).length, Object.keys(now.colors).length - 2);
  assert.equal(by.now.flare, '#123456'); assert.equal(by.now.flareInner, now.colors.flareInner);
  assert.equal('flare' in by['old-copy'], false, 'a copy is the same file, not one with the defaults written in');
});
