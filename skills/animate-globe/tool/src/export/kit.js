/* Export kit: the text of every file an export hands over (the integration prompt, the embed snippet, the standalone
 * page) and a zip writer. Pure: no DOM, so the designer, the dev server and the tests all build the same kit.
 * GlobeKit.make({ G, lib, engineSource }) -> the generators. G: the engine (AnimatedGlobe). lib: GlobeLib.
 * engineSource(config) -> the engine text an export carries for that design. Never part of an export itself. */
(function (root) {
'use strict';

const hasTimeline = c => c.timeline.enabled && c.timeline.keyframes.length > 0;
// Optional engine modules: { id of their <script> / source file, uses(config) }. An export carries only the ones a
// design uses.
// The draw module follows the timeline module: it reads what the timeline says in the same frame.
// The flare module comes last, and only with the flare on: a flare that is off draws nothing, whatever its motion.
const MODULE_BLOCKS = Object.freeze([{ id: 'globe-overlays', uses: c => c.overlays.length > 0 }, { id: 'globe-timeline', uses: hasTimeline },
  { id: 'globe-draw', uses: c => hasTimeline(c) && c.timeline.keyframes.some(k => k.type === 'draw') },
  { id: 'globe-flare', uses: c => c.flare.enabled }]);
// The engine file an export carries for design c. text: id -> that block's export text (comments already stripped).
function engineSource(c, text) {
  return [text('globe-engine')].concat(MODULE_BLOCKS.filter(m => c && m.uses(c)).map(m => text(m.id))).join('\n');
}

function make(deps) {
  const G = deps.G, GlobeLib = deps.lib, engineSource = deps.engineSource;
  const forHtml = (value, indent) => JSON.stringify(value, null, indent).replace(/</g, '\\u003c');
  // fonts: { key: dataUrl } to build the overlay fonts into the page, or null.
  function pageText(c, land, tier, fonts) {
    const open = '<' + 'script>', close = '</' + 'script>';
    const given = (land ? ['landData: LAND'] : []).concat(fonts ? ['fontData: FONTS'] : []);
    return [
      '<!DOCTYPE html>', '<html lang="en">', '<head>', '<meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1">', '<title>Globe</title>',
      '<link rel="icon" href="data:,">',
      '<style>', '  html, body { height: 100%; margin: 0; background: ' + (c.globe.backgroundTransparent ? 'transparent' : c.colors.background) + '; }',
    ].concat(fillsWindow(c)
      ? ['  #globe { position: fixed; inset: 0' + GlobeLib.wrapperCss(c).split('; ').filter(d => /^(border-radius|overflow)/.test(d)).map(d => '; ' + d).join('') + '; }']
      : ['  body { display: grid; place-items: center; }', '  #globe { ' + GlobeLib.wrapperCss(c) + '; }']
    ).concat(['</style>', '</head>', '<body>', '',
      '<div id="globe"></div>', '', open, engineSource(c) + close, '', open,
      land ? 'const LAND = { "' + tier + '": ' + land.replace(/</g, '\\u003c') + ' };\n' : null,
      fonts ? 'const FONTS = ' + forHtml(fonts, 0) + ';\n' : null,
      'const CONFIG = ' + forHtml(c, 2) + ';', '',
      'const globe = AnimatedGlobe.create(document.getElementById(\'globe\'), CONFIG' + (given.length ? ', { ' + given.join(', ') + ' }' : '') + ');',
      close, '', '</body>', '</html>', ''
    ]).filter(l => l !== null).join('\n');
  }
  // Both sides responsive: the standalone page lets the globe fill the window, as it always has.
  const fillsWindow = c => c.container.width === 'responsive' && c.container.height === 'responsive';
  // The size, in words, for the integration prompt.
  function sizeWords(c) {
    const k = c.container;
    if (k.width === 'fixed' && k.height === 'fixed') return 'a fixed ' + k.widthPx + ' × ' + k.heightPx + ' px box';
    const w = k.width === 'fixed' ? k.widthPx + ' px wide' : 'full width';
    const h = k.height === 'fixed' ? k.heightPx + ' px tall' : k.height === 'aspect' ? 'at a ' + ratioName(k.aspect) + ' aspect ratio' : 'as tall as the space it is given';
    return w + ', ' + h;
  }
  const RATIOS = [[1.7778, '16:9'], [1.3333, '4:3'], [1, '1:1'], [2.3333, '21:9']];
  const ratioName = a => { const r = RATIOS.find(x => Math.abs(x[0] - a) < 0.001); return r ? r[1] : String(+a.toFixed(4)) + ':1'; };
  function snippetText(c) {
    const open = '<' + 'script', close = '</' + 'script>';
    return [
      '<!-- Animated Globe: the smallest embed. Keep animated-globe.js next to this page. -->', '',
      '<!-- 1. A box with a size. The globe fills it and follows it when it resizes. -->',
      '<div id="globe" style="' + GlobeLib.wrapperCss(c) + '"></div>', '',
      '<!-- 2. The engine -->', open + ' src="animated-globe.js">' + close, '',
      '<!-- 3. The design -->', open + '>',
      '  const globe = AnimatedGlobe.create(document.getElementById(\'globe\'), ' + forHtml(c, 2).replace(/\n/g, '\n  ') + ');',
      close, ''
    ].join('\n');
  }
  function promptText(c, tier) {
    const bt = '`', fence = '```', ov = c.overlays;
    // What someone checking the result should see: each shown text overlay's words, and "a logo" per shown logo.
    const shows = ov.filter(o => o.visible && (o.type === 'logo' ? !!o.svg : !!o.text.trim())).map(o => (o.type === 'logo' ? 'a logo' : o.text.replace(/\s+/g, ' ').trim()));
    const notes = [];
    notes.push(c.globe.backgroundTransparent
      ? '- ' + bt + 'globe.backgroundTransparent' + bt + ' is on, so the canvas is see-through and the page behind it shows. Do not put an opaque box behind the globe unless I ask.'
      : '- The canvas paints its own background (' + bt + c.colors.background + bt + '). Give the section around it the same color so a resize never flashes another one.');
    notes.push(c.globe.preview
      ? '- ' + bt + 'globe.preview' + bt + ' is on: the globe turns and animates by itself.'
      : '- ' + bt + 'globe.preview' + bt + ' is off: the globe holds still until a visitor hovers or drags it. That is intended, not a bug.');
    notes.push(fillsWindow(c)
      ? '- Size: the globe fills its container, so the container decides the size. The embed snippet uses ' + bt + GlobeLib.wrapperCss(c) + bt + '; use whatever size I ask for.'
      : '- Size: this design is ' + sizeWords(c) + ' (' + bt + GlobeLib.wrapperCss(c) + bt + '). ' + bt + 'create()' + bt + ' applies that size to the element it is given, so do not fight it with other CSS, and do not stretch it to the full window.');
    if (c.flare.enabled) notes.push('- The Atmospheric Flare (' + bt + 'flare' + bt + ') glows outside the globe\'s edge only, and moves only while the globe animates. ' + bt + 'animated-globe.js' + bt + ' in this kit includes the flare code. Keep the file whole.');
    if (c.container.position === 'fixed') notes.push('- ' + bt + 'container.position' + bt + ' is ' + bt + 'fixed' + bt + ': the globe\'s center sits ' + c.container.x + ' px from the left and ' + c.container.y + ' px from the top of its container, and may be cropped by it on purpose.');
    if (c.globe.fit === 'cover') notes.push('- ' + bt + 'globe.fit' + bt + ' is ' + bt + 'cover' + bt + ': the globe is sized from the longer side of its container and is cropped by it on purpose. Keep the container the shape I ask for instead of forcing a square.');
    if (c.light.enabled && c.light.mode === 'time') notes.push('- The light is in time-of-day mode' + (c.light.animate ? ' with the day animation playing: a full day and night passes every ' + c.light.duration + ' seconds' + (c.light.loop ? ', on repeat' : ', once') + '. It plays whether or not ' + bt + 'globe.preview' + bt + ' is on.' : c.light.now ? ' and follows the real clock, so it will look different at different times of day.' : ', fixed at ' + c.light.date + ' ' + c.light.clock + ' (' + c.light.zone + ').'));
    return [
      '# Add the Animated Globe to this project', '',
      'You are wiring a finished globe component into this codebase. It is already designed and built. Integrate it cleanly: do not rewrite the engine, restyle the globe or swap in another globe library.', '',
      '## What is in the kit', '',
      'The folder ' + bt + 'animated-globe-kit/' + bt + ' holds everything you need:', '',
      '- ' + bt + 'animated-globe.js' + bt + ' is the engine: plain JavaScript, no dependencies, no build step. It draws with WebGL2 into a canvas it creates. It always sets ' + bt + 'window.AnimatedGlobe' + bt + ', and under CommonJS it is also ' + bt + 'module.exports' + bt + '. Vendor it as it is.',
      '- ' + bt + 'globe.config.json' + bt + ' is the design. Pass it to the engine unchanged.',
      '- ' + bt + 'globe.html' + bt + ' is a working page with this exact design. Open it first: your result must look the same.',
      '- ' + bt + 'embed-snippet.html' + bt + ' is the smallest possible embed.',
      '- ' + bt + 'land-' + tier + '.json' + bt + ', when present, is the coastline data, so this project can host it itself.', '',
      '## Steps', '',
      '1. Find out how this project loads third-party scripts and where static assets live. Copy ' + bt + 'animated-globe.js' + bt + ' and ' + bt + 'globe.config.json' + bt + ' to the matching places. Do not reformat the engine file; exclude it from linting and formatting if needed.',
      '2. Build one small wrapper in this project\'s own framework and style (a component, partial or module). It renders a container element with a real width and height. The globe fills that container and follows it when it resizes.',
      '3. Create the globe once the container exists in the browser, keep the returned instance, and call ' + bt + 'destroy()' + bt + ' when the container goes away.',
      '4. Put the wrapper where I asked for it. If I have not said where, ask before choosing.',
      '5. Run the checks at the end and tell me the result of each one.', '',
      '## Using the engine', '',
      fence + 'js', 'const globe = AnimatedGlobe.create(container, config, options);', fence, '',
      bt + 'container' + bt + ' is an element or an existing ' + bt + '<canvas>' + bt + '. Given an element, the engine adds its own canvas that fills it, and sets ' + bt + 'position: relative' + bt + ' on the element if it is not positioned. ' + bt + 'config' + bt + ' is the contents of ' + bt + 'globe.config.json' + bt + '. ' + bt + 'options' + bt + ' is optional:', '',
      '| Option | Meaning |', '| --- | --- |',
      '| ' + bt + 'landUrls' + bt + ' | ' + bt + '{ "110m": url, "50m": url }' + bt + ' to load the coastline files from somewhere else |',
      '| ' + bt + 'landData' + bt + ' | ' + bt + '{ "110m": object, "50m": object }' + bt + ' to hand over coastline JSON that is already loaded, so nothing is fetched |'
    ].concat(ov.length ? [
      '| ' + bt + 'fontUrls' + bt + ' | Base URL for self-hosted overlay fonts |',
      '| ' + bt + 'fontData' + bt + ' | ' + bt + '{ key: dataUrl }' + bt + ' of fonts that are already loaded |'
    ] : [], [
      '| ' + bt + 'touchAction' + bt + ' | CSS ' + bt + 'touch-action' + bt + ' for the canvas. The default ' + bt + '"none"' + bt + ' gives every touch drag to the globe. Use ' + bt + '"pan-y"' + bt + ' when the globe sits in a page that scrolls |',
      '| ' + bt + 'maxDpr' + bt + ' | Highest device pixel ratio to render at. Default 2 |',
      '| ' + bt + 'onStatus(status)' + bt + ' | Called with ' + bt + '{ state, message, detail }' + bt + ', where state is "loading", "ready" or "error". If you pass it, you show the messages yourself; otherwise the engine shows its own error notice inside the container |',
      '| ' + bt + 'onViewChange(latitude, longitude)' + bt + ' | Called while the globe turns |',
      '| ' + bt + 'onSun({ ms, latitude, longitude })' + bt + ' | Called about ten times a second in time-of-day mode |',
      '| ' + bt + 'onChange(patch)' + bt + ' | Called when the engine changes its own config, for example when a one-off day animation ends |',
      '| ' + bt + 'reducedMotion' + bt + ' | ' + bt + '"ignore"' + bt + ' animates even for visitors who ask for reduced motion. Leave it out unless I ask |', '',
      'Methods on the returned object:', '',
      '| Method | What it does |', '| --- | --- |',
      '| ' + bt + 'update(patch, { transition, replace })' + bt + ' | Merges a partial config. ' + bt + 'transition' + bt + ' (milliseconds) eases color changes. ' + bt + 'replace: true' + bt + ' swaps in a whole config |',
      '| ' + bt + 'getConfig()' + bt + ' | ' + (hasTimeline(c) ? 'The config as designed: never a mid-animation state, and not where a visitor has turned the globe' : 'The current config, including where the globe is turned') + ' |',
      '| ' + bt + 'getView()' + bt + ' | ' + bt + '{ latitude, longitude }' + bt + ' at the center of the view |',
      '| ' + bt + 'setInset({ top, right, bottom, left }, animate)' + bt + ' | Keeps the globe clear of UI that overlaps the canvas, in CSS pixels |',
      '| ' + bt + 'pause()' + bt + ' and ' + bt + 'resume()' + bt + ' | Stop and restart drawing |',
      '| ' + bt + 'retry()' + bt + ' | Loads the coastline again after an error |',
      '| ' + bt + 'snapshot(callback, type)' + bt + ' | Hands a Blob of the current frame to the callback |',
      '| ' + bt + 'destroy()' + bt + ' | Stops everything and removes the canvas the engine created, with its WebGL context. A canvas you passed in is cleared and kept, ready for another ' + bt + 'create()' + bt + ' |', '',
      'The engine also exposes ' + bt + 'AnimatedGlobe.DEFAULT_CONFIG' + bt + ', ' + bt + 'AnimatedGlobe.RANGES' + bt + ' (minimum, maximum and step for every number), ' + bt + 'AnimatedGlobe.ENUMS' + bt + ' (allowed values) and ' + bt + 'AnimatedGlobe.sanitize(config)' + bt + ', in case I later ask for some settings to become props.', '',
      '## What the engine already does', '',
      'Do not rebuild any of this around it:', '',
      '- sharp rendering on high-density screens, and resizing with its container',
      '- pausing while the tab is hidden or the globe is scrolled out of view',
      '- ' + bt + 'prefers-reduced-motion' + bt + ': the globe holds still, and arcs are drawn as still lines',
      '- mouse and touch dragging with inertia, plus arrow keys when the canvas has focus',
      '- a visible notice with a retry button if the coastline data cannot be loaded',
      '- a notice if the browser drops the graphics context, and a fresh start by itself when the context returns', '',
      '## Framework notes', '',
      '- Loading the file is safe during server rendering, because it only touches the page inside ' + bt + 'create()' + bt + '. But ' + bt + 'create()' + bt + ' must run in the browser: ' + bt + 'useEffect' + bt + ' in React, ' + bt + 'onMounted' + bt + ' in Vue, ' + bt + 'onMount' + bt + ' in Svelte, a client component in Next.js.',
      '- Never create the globe during render, and never recreate it when props change. Create it once, then call ' + bt + 'update()' + bt + '.',
      '- With a bundler, import the file for its side effect and read ' + bt + 'window.AnimatedGlobe' + bt + '. With plain HTML, use a script tag.',
      '- A React wrapper looks like this:', '',
      fence + 'jsx',
      'import { useEffect, useRef } from \'react\';',
      'import \'./vendor/animated-globe.js\';',
      'import config from \'./globe.config.json\';',
      '',
      'export function Globe({ className }) {',
      '  const ref = useRef(null);',
      '  useEffect(() => {',
      '    const globe = window.AnimatedGlobe.create(ref.current, config, { touchAction: \'pan-y\' });',
      '    return () => globe.destroy();',
      '  }, []);',
      '  return <div ref={ref} className={className} />;',
      '}',
      fence, '',
      '## Coastline data', '',
      'The engine downloads its coastline from jsDelivr, pinned to ' + bt + 'world-atlas@2.0.2' + bt + ':', '',
      '- ' + G.LAND_URLS['110m'] + ' (used when ' + bt + 'land.detail' + bt + ' is below 0.3)',
      '- ' + G.LAND_URLS['50m'] + ' (used otherwise)', '',
      'This design uses the ' + bt + tier + bt + ' file. If this project has a Content Security Policy, allow that origin in ' + bt + 'connect-src' + bt + ', or host the file here and pass ' + bt + 'landUrls' + bt + '. If the globe must work with no network at all, load the JSON yourself and pass ' + bt + 'landData' + bt + '.', ''
    ], overlayNotes(c), timelineNotes(c), [
      '## The design', '',
      bt + 'globe.config.json' + bt + ', for reference:', '',
      fence + 'json', JSON.stringify(c, null, 2), fence, '',
      'About this design:', ''
    ], notes, [
      '',
      '## Checks', '',
      '- [ ] At the same size, the integrated globe matches ' + bt + 'globe.html' + bt + '.',
      '- [ ] The browser console shows no errors or warnings from the globe.',
      '- [ ] Resizing the window keeps the globe sharp and in proportion.',
      '- [ ] Leaving and re-entering the view ten times (route change, unmount or hot reload) leaves exactly one canvas and no warning about too many WebGL contexts.',
      '- [ ] With requests to the coastline URL blocked, a readable notice appears instead of an empty sphere.',
      '- [ ] On a touch device, the page can still be scrolled past the globe.',
      '- [ ] If the project has a Content Security Policy, the coastline file loads under it.'
    ], shows.length ? ['- [ ] Every overlay shows: ' + shows.join(', ') + '.'] : [], !hasTimeline(c) ? [] : [
      c.timeline.play === 'loop'
        ? '- [ ] The timeline loops. It pauses while the pointer is over the globe, and plays on ' + c.timeline.delayPause + ' seconds after the pointer leaves.'
        : '- [ ] The timeline plays once when the globe comes into view, and comes to rest looking like ' + bt + 'globe.html' + bt + ' at rest.',
      '- [ ] With reduced motion turned on in the system settings, the globe shows its resting state at once, with no animation.'
    ], ['']).join('\n');
  }
  function timelineNotes(c) {
    if (!hasTimeline(c)) return [];
    const bt = '`', t = c.timeline, n = t.keyframes.length, d = +G.timeline.util.duration(t).toFixed(2);
    return [
      '## Timeline', '',
      'This design has a timeline: ' + n + ' keyframe' + (n === 1 ? '' : 's') + ' over ' + d + ' seconds that animate the globe into the design. The engine plays it by itself. Do not animate the globe from outside, and do not add an entrance animation of your own.', '',
      t.play === 'loop'
        ? '- It loops. A visitor who hovers over or drags the globe pauses it and sees the design at rest (the End state). ' + t.delayPause + ' seconds after they leave (' + bt + 'timeline.delayPause' + bt + '), it plays on from where it stopped.'
        : '- It plays once, when the globe first comes into view, and then rests on the design (the End state). A drag or an arrow key while it plays skips to the end.',
      '- ' + bt + 'getConfig()' + bt + ' returns the designed values, never a mid-animation state, so it is safe to read or save at any moment.',
      '- For visitors who ask for reduced motion the timeline does not play: the globe shows the End state at once.',
      '- To drive it yourself, pass ' + bt + 'timeline: \'manual\'' + bt + ' in the options, then call ' + bt + 'globe.timeline.play()' + bt + ', ' + bt + 'globe.timeline.pause()' + bt + ', ' + bt + 'globe.timeline.seek(seconds)' + bt + ' and ' + bt + 'globe.timeline.restart()' + bt + '. ' + bt + 'globe.timeline.state()' + bt + ' returns ' + bt + '{ state, t, duration }' + bt + '.',
      '- The option ' + bt + 'onTimeline({ state, t, duration })' + bt + ' reports progress. ' + bt + 'state' + bt + ' is "idle", "playing", "paused", "waiting", "returning" or "ended".',
      '- ' + bt + 'animated-globe.js' + bt + ' in this kit includes the timeline code. Keep the file whole.', ''
    ];
  }
  // The prompt's Overlays section, after the coastline: empty for a design without overlays.
  function overlayNotes(c) {
    const ov = c.overlays, bt = '`';
    if (!ov.length) return [];
    const fonts = G.overlays.util.fontsInUse(c, {});
    return [
      '## Overlays', '',
      'This design has ' + ov.length + ' overlay' + (ov.length === 1 ? '' : 's') + '. The engine draws them itself: Screen and Ring overlays in an SVG layer it adds over the canvas, Surface overlays inside the WebGL canvas.', '',
      '- Overlays need a container element. Pass an element, not a bare ' + bt + '<canvas>' + bt + ', so the layer has somewhere to go.'
    ].concat(fonts.length ? ['- Fonts load from ' + bt + 'https://cdn.jsdelivr.net' + bt + '. With a Content Security Policy, allow that origin in ' + bt + 'font-src' + bt + ', or host the woff2 files here and pass ' + bt + 'fontUrls: \'/path/to/fonts/\'' + bt + ' (the files keep their names, for example ' + bt + fonts[0].key + '.woff2' + bt + ').'] : [],
      ov.some(o => o.type === 'logo') ? ['- Logos are carried inside the config as cleaned SVG text. Keep ' + bt + 'globe.config.json' + bt + ' whole; do not move the logos out of it.'] : [], ['']);
  }
  // A zip with every file stored uncompressed: enough to hand over a folder without pulling in a library.
  function zip(files) {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; }
    const crc = buf => { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    const now = new Date(), enc = new TextEncoder(), parts = [], central = [];
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1), date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    let offset = 0;
    for (const f of files) {
      const name = enc.encode(f.name), sum = crc(f.data), size = f.data.length;
      const head = new DataView(new ArrayBuffer(30));
      head.setUint32(0, 0x04034b50, true); head.setUint16(4, 20, true); head.setUint16(6, 0x0800, true);
      head.setUint16(10, time, true); head.setUint16(12, date, true); head.setUint32(14, sum, true);
      head.setUint32(18, size, true); head.setUint32(22, size, true); head.setUint16(26, name.length, true);
      parts.push(new Uint8Array(head.buffer), name, f.data);
      const entry = new DataView(new ArrayBuffer(46));
      entry.setUint32(0, 0x02014b50, true); entry.setUint16(4, 20, true); entry.setUint16(6, 20, true); entry.setUint16(8, 0x0800, true);
      entry.setUint16(12, time, true); entry.setUint16(14, date, true); entry.setUint32(16, sum, true);
      entry.setUint32(20, size, true); entry.setUint32(24, size, true); entry.setUint16(28, name.length, true); entry.setUint32(42, offset, true);
      central.push(new Uint8Array(entry.buffer), name);
      offset += 30 + name.length + size;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, central.reduce((n, p) => n + p.length, 0), true); end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]), { type: 'application/zip' });
  }

  // Every file of the kit as [{ name, text }], in the order "Download all" writes them. ctx: { tier, land }, where land
  // is the coastline JSON text to include (or null to leave it out).
  function kitFiles(c, ctx) {
    const files = [
      { name: 'INTEGRATION_PROMPT.md', text: promptText(c, ctx.tier) }, { name: 'animated-globe.js', text: engineSource(c) },
      { name: 'globe.config.json', text: JSON.stringify(c, null, 2) + '\n' },
      { name: 'globe.html', text: pageText(c, null) }, { name: 'embed-snippet.html', text: snippetText(c) }
    ];
    if (ctx.land) files.push({ name: 'land-' + ctx.tier + '.json', text: ctx.land });
    return files;
  }

  return Object.freeze({ forHtml: forHtml, pageText: pageText, fillsWindow: fillsWindow, sizeWords: sizeWords, RATIOS: RATIOS,
    ratioName: ratioName, snippetText: snippetText, promptText: promptText, timelineNotes: timelineNotes,
    overlayNotes: overlayNotes, zip: zip, kitFiles: kitFiles, hasTimeline: hasTimeline });
}

const GlobeKit = Object.freeze({ make: make, MODULE_BLOCKS: MODULE_BLOCKS, engineSource: engineSource, hasTimeline: hasTimeline });
root.GlobeKit = GlobeKit;
if (typeof module === 'object' && module.exports) module.exports = GlobeKit;
})(typeof window !== 'undefined' ? window : globalThis);
