/* Timeline module: plays a design's keyframes as the journey into it (spec 10). Optional: an export carries this
 * block only when a design has a timeline. It registers itself with the engine and touches no DOM until a globe is
 * created. It never changes a config: what it animates goes to the engine as overrides. */
(function (root) {
'use strict';
const G = root.AnimatedGlobe;
if (!G) return;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const isObj = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const has = (o, k) => isObj(o) && k in o;
const isNum = v => typeof v === 'number' && isFinite(v);

// Places a Fly to keyframe can name.
const CITIES = [
  ['Amsterdam', 52.37, 4.9], ['Athens', 37.98, 23.73], ['Auckland', -36.85, 174.76], ['Bangkok', 13.76, 100.5], ['Barcelona', 41.39, 2.17],
  ['Beijing', 39.9, 116.41], ['Berlin', 52.52, 13.4], ['Bogotá', 4.71, -74.07], ['Boston', 42.36, -71.06], ['Buenos Aires', -34.6, -58.38],
  ['Cairo', 30.04, 31.24], ['Cape Town', -33.92, 18.42], ['Chicago', 41.88, -87.63], ['Copenhagen', 55.68, 12.57], ['Delhi', 28.61, 77.21],
  ['Denver', 39.74, -104.99], ['Dubai', 25.2, 55.27], ['Dublin', 53.35, -6.26], ['Frankfurt', 50.11, 8.68], ['Helsinki', 60.17, 24.94],
  ['Ho Chi Minh City', 10.82, 106.63], ['Hong Kong', 22.32, 114.17], ['Honolulu', 21.31, -157.86], ['Istanbul', 41.01, 28.98], ['Jakarta', -6.21, 106.85],
  ['Johannesburg', -26.2, 28.05], ['Karachi', 24.86, 67.01], ['Kuala Lumpur', 3.14, 101.69], ['Lagos', 6.52, 3.38], ['Lima', -12.05, -77.04],
  ['Lisbon', 38.72, -9.14], ['London', 51.51, -0.13], ['Los Angeles', 34.05, -118.24], ['Madrid', 40.42, -3.7], ['Manila', 14.6, 120.98],
  ['Melbourne', -37.81, 144.96], ['Mexico City', 19.43, -99.13], ['Miami', 25.76, -80.19], ['Milan', 45.46, 9.19], ['Montreal', 45.5, -73.57],
  ['Moscow', 55.76, 37.62], ['Mumbai', 19.08, 72.88], ['Nairobi', -1.29, 36.82], ['New York', 40.71, -74.01], ['Oslo', 59.91, 10.75],
  ['Paris', 48.86, 2.35], ['Prague', 50.08, 14.44], ['Reykjavik', 64.15, -21.94], ['Rio de Janeiro', -22.91, -43.17], ['Riyadh', 24.71, 46.68],
  ['Rome', 41.9, 12.5], ['San Francisco', 37.77, -122.42], ['Santiago', -33.45, -70.67], ['São Paulo', -23.55, -46.63], ['Seattle', 47.61, -122.33],
  ['Seoul', 37.57, 126.98], ['Shanghai', 31.23, 121.47], ['Singapore', 1.35, 103.82], ['Stockholm', 59.33, 18.07], ['Sydney', -33.87, 151.21],
  ['Taipei', 25.03, 121.57], ['Tel Aviv', 32.09, 34.78], ['Tokyo', 35.68, 139.69], ['Toronto', 43.65, -79.38], ['Vancouver', 49.28, -123.12],
  ['Vienna', 48.21, 16.37], ['Warsaw', 52.23, 21.01], ['Zurich', 47.38, 8.54]
].map(c => Object.freeze({ name: c[0], lat: c[1], lon: c[2] })).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

/* ------------------------------------------------------------------ *
 * Evaluation: pure, so it is the same in a test, a scrub and a play
 * ------------------------------------------------------------------ */
const EASE = {
  linear: u => u,
  easeIn: u => u * u * u,
  easeOut: u => 1 - Math.pow(1 - u, 3),
  easeInOut: u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(2 - 2 * u, 3) / 2),
  spring: u => 1 - Math.exp(-6 * u) * Math.cos(9 * u) * (1 - u)     // past the end and back, landing on it
};
// Eased progress for progress u. Outside 0..1 it is the nearer end.
const ease = (name, u) => (u <= 0 ? 0 : u >= 1 ? 1 : (EASE[name] || EASE.easeOut)(u));

// A keyframe value as a plain one: a number or a switch stays, 'design' is the designed value dv, and { rel: k } is
// dv × k (how 'mul') or dv + k (how 'add').
function resolve(v, dv, how) {
  if (v === 'design' || v === undefined) return dv;
  if (isObj(v)) return how === 'mul' ? dv * v.rel : how === 'add' ? dv + v.rel : dv;
  return v;
}

const INSTANT = { overlayBegin: 1, overlayPause: 1, overlayStop: 1, landStyle: 1, arcs: 1, markers: 1 };   // types with no length
const isInstant = type => !!INSTANT[type];
const duration = tl => tl.keyframes.reduce((m, k) => Math.max(m, k.at + (INSTANT[k.type] ? 0 : k.dur)), 0);

const fixedPos = d => d.container.position === 'fixed';
// For each type, the values it drives: [key in from/to, path it overrides (or a function of the design), how a relative
// value and an ease apply ('mul' | 'add' | 'set': a switch that changes at the keyframe's time), lowest, highest].
const PROPS = {
  zoom: [['scale', 'globe.scale', 'mul', 0.05, 3]],
  position: [['x', d => (fixedPos(d) ? 'container.x' : 'globe.offsetX'), 'add'], ['y', d => (fixedPos(d) ? 'container.y' : 'globe.offsetY'), 'add']],
  rotationSpeed: [['speed', 'interaction.speed', 'mul', 0, 20], ['direction', 'interaction.direction', 'set']],
  opacity: [['opacity', 'opacity', 'mul', 0, 1]],
  light: [['azimuth', 'light.azimuth', 'add'], ['elevation', 'light.elevation', 'add', -90, 90], ['timeOfDay', 'light.clock', 'add']],
  atmosphere: [['intensity', 'atmosphere.intensity', 'mul', 0, 4]],
  flare: [['intensity', 'flare.intensity', 'mul', 0, 4]],
  landReveal: [['amount', 'reveal', 'mul', 0, 1]],
  draw: [['amount', 'draw', 'mul', 0, 1], ['style', 'drawStyle', 'set']],   // read by the draw module, which keeps the style names
  landStyle: [['style', 'land.style', 'set']],
  arcs: [['enabled', 'arcs.enabled', 'set']],
  markers: [['show', 'markers.show', 'set']]
};
const hours = clock => { const m = /^(\d\d):(\d\d)$/.exec(clock); return m ? +m[1] + m[2] / 60 : 12; };
// Now, for a design whose light follows the real time: on the clock of the light's time zone, or the visitor's own.
function today(zone) { const w = G.time.utcToWall(Date.now(), zone); return { hours: hours(w.clock), date: w.date }; }
const dated = l => !l.now && /^\d{4}-\d\d-\d\d$/.test(l.date);
// Holds the light at a time of day, in hours. A set time needs a set day: today's, unless the design has its own.
function setClock(values, design, h) {
  values['light.clock'] = clockOf(h); values['light.now'] = false; values['light.animate'] = false;
  if (dated(design.light)) delete values['light.date']; else values['light.date'] = today(design.light.zone).date;
}
const clockOf = h => { const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440, p = n => (n < 10 ? '0' : '') + n; return p(Math.floor(m / 60)) + ':' + p(m % 60); };
// The designed value at an override path. A path with no dot is not in the config (opacity, reveal, draw, drawStyle): 1.
function designValue(design, path) {
  const i = path.indexOf('.');
  if (i < 0) return 1;
  if (path === 'light.clock') return dated(design.light) ? hours(design.light.clock) : today(design.light.zone).hours;
  return design[path.slice(0, i)][path.slice(i + 1)];
}
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, u) => { const x = hexRgb(a), y = hexRgb(b); return '#' + x.map((v, i) => ('0' + Math.round(v + (y[i] - v) * u).toString(16)).slice(-2)).join('').toUpperCase(); };
const isHex = v => typeof v === 'string' && /^#[0-9A-F]{6}$/i.test(v);

// One value of one lane at time t. ks: the keyframes that give it, in time order. from(k) and to(k) read it from a
// keyframe (undefined when the keyframe doesn't say). how: 'mul' | 'add' | 'set' | 'color'.
// A keyframe eases from its from, or from the value in effect when it starts, to its to, and the value then holds. A
// later keyframe cuts in from wherever the value is. Before the first keyframe the value is that keyframe's from, or the design.
function laneValue(ks, from, to, t, dv, how) {
  const okay = v => (how === 'set' ? v !== undefined : how === 'color' ? isHex(v) : isNum(v));
  const res = v => { const r = resolve(v, dv, how); return okay(r) ? r : dv; };
  const val = (i, time) => {
    if (i < 0) return from(ks[0]) !== undefined ? res(from(ks[0])) : dv;
    const k = ks[i];
    if (time < k.at) return val(i - 1, time);
    const a = from(k) !== undefined ? res(from(k)) : val(i - 1, k.at), b = to(k) !== undefined ? res(to(k)) : a;
    if (how === 'set') return b;
    const u = k.dur > 0 ? ease(k.ease, (time - k.at) / k.dur) : 1;
    return how === 'color' ? mixHex(a, b, u) : a + (b - a) * u;
  };
  return val(ks.length - 1, t);
}

const sortedBy = new WeakMap();                                    // a config's keyframes list -> the same in time order
let saidNoDraw = false;
function inOrder(tl) {
  let s = sortedBy.get(tl.keyframes);
  if (!s) {
    s = tl.keyframes.map((k, i) => [k, i]).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(x => x[0]); sortedBy.set(tl.keyframes, s);
    // a draw keyframe needs the draw module; without it, say so once per page
    if (!saidNoDraw && !G.draw && s.some(k => k.type === 'draw')) { saidNoDraw = true; console.info("The draw module isn't loaded, so this globe goes without its draw."); }
  }
  return s;
}
const cityNamed = name => CITIES.find(c => c.name.toLowerCase() === String(name).toLowerCase());
// Where a rotation or flyTo keyframe's from or to points: { lat, lon }, or null when it names nothing.
function placeOf(v, design) {
  if (!isObj(v) || !('lat' in v || 'lon' in v || 'city' in v)) return null;
  const c = 'city' in v ? cityNamed(v.city) : null, g = design.globe;
  if (c) return { lat: c.lat, lon: c.lon };
  const la = resolve(v.lat, g.latitude, 'add'), lo = resolve(v.lon, g.longitude, 'add');
  return { lat: clamp(isNum(la) ? la : g.latitude, -90, 90), lon: isNum(lo) ? lo : g.longitude };
}

// Everything the timeline says at time t:
//   values:   { override path: value } for the properties some keyframe drives, and no others
//   overlays: { id: { alpha, paused } } for the overlays that have keyframes. They start hidden.
//   face:     the rotation or flyTo keyframe in force, as { id, from: { lat, lon } | null, to: { lat, lon }, u }, or
//             null. A from of null means "from wherever the globe faces when it starts", which only a running globe knows.
function stateAt(tl, design, t) {
  const all = inOrder(tl), values = {}, overlays = {};
  let face = null;
  const ofType = type => all.filter(k => k.type === type);
  for (const type in PROPS) {
    const ks = ofType(type);
    if (!ks.length) continue;
    for (const p of PROPS[type]) {
      const key = p[0], path = typeof p[1] === 'function' ? p[1](design) : p[1], how = p[2];
      const mine = ks.filter(k => has(k.from, key) || has(k.to, key));
      if (!mine.length) continue;
      if (type === 'light' && (key === 'timeOfDay') !== (design.light.mode === 'time')) continue;   // the keys of the other light mode
      const dv = designValue(design, path);
      let v = laneValue(mine, k => (has(k.from, key) ? k.from[key] : undefined), k => (has(k.to, key) ? k.to[key] : undefined), t, dv, how);
      if (p.length > 3) v = clamp(v, p[3], p[4]);
      if (path === 'light.clock') { setClock(values, design, v); continue; }
      if (path === 'interaction.direction') v = v < 0 ? -1 : 1;
      else if (path === 'land.style') v = G.ENUMS['land.style'].indexOf(v) >= 0 ? v : dv;
      else if (how === 'set' && typeof v !== 'string') v = !!v;         // a name (a draw's style) stays a name
      values[path] = v;
      // a rotation speed in force turns auto-rotation on, even with Preview off
      if (path === 'interaction.speed' && (t >= mine[0].at || has(mine[0].from, key))) values['globe.preview'] = true;
    }
  }
  const themes = ofType('theme'), colorsOf = (k, end) => (has(k[end], 'colors') && isObj(k[end].colors) ? k[end].colors : null);
  for (const name in design.colors) {
    const mine = themes.filter(k => has(colorsOf(k, 'from'), name) || has(colorsOf(k, 'to'), name));
    if (mine.length) values['colors.' + name] = laneValue(mine, k => (has(colorsOf(k, 'from'), name) ? k.from.colors[name] : undefined),
      k => (has(colorsOf(k, 'to'), name) ? k.to.colors[name] : undefined), t, design.colors[name], 'color');
  }
  for (const k of all) {
    if (k.type.indexOf('overlay') !== 0) continue;
    const o = overlays[k.target] || (overlays[k.target] = { alpha: 0, paused: false });
    if (t < k.at) continue;
    const u = k.dur > 0 ? ease(k.ease, (t - k.at) / k.dur) : 1;
    if (k.type === 'overlayBegin') { o.alpha = 1; o.paused = false; }
    else if (k.type === 'overlayPause') o.paused = true;
    else if (k.type === 'overlayStop') o.alpha = 0;
    else if (k.type === 'overlayFadeIn') { o.alpha += (1 - o.alpha) * u; o.paused = false; }
    else o.alpha *= 1 - u;
  }
  const turns = all.filter(k => k.type === 'rotation' || k.type === 'flyTo');
  if (turns.length) {
    let k = null;
    for (const x of turns) if (t >= x.at) k = x;
    const g = design.globe, home = { lat: g.latitude, lon: g.longitude };
    if (!k) { const f = placeOf(turns[0].from, design); if (f) face = { id: turns[0].id + ':from', from: null, to: f, u: 1 }; }
    else if (t < k.at + Math.max(k.dur, 0.05)) face = { id: k.id, from: placeOf(k.from, design), to: placeOf(k.to, design) || home, u: k.dur > 0 ? ease(k.ease, (t - k.at) / k.dur) : 1 };
  }
  return { values: values, overlays: overlays, face: face };
}

/* ------------------------------------------------------------------ *
 * Playback
 * ------------------------------------------------------------------ */
// What a blend shows part of the way from one state to another. A value one side doesn't drive is the design's there.
// Numbers and colors ease; a switch or a name takes the new value at once.
function mixStates(a, b, u, design) {
  const raw = path => designValue(design, path);
  const values = {}, overlays = {}, unsaid = { alpha: 1, paused: false };
  for (const k of Object.keys(a.values).concat(Object.keys(b.values))) {
    if (k in values) continue;
    const x = k in a.values ? a.values[k] : raw(k), y = k in b.values ? b.values[k] : raw(k);
    values[k] = isNum(x) && isNum(y) ? x + (y - x) * u : isHex(x) && isHex(y) ? mixHex(x, y, u) : y;
  }
  if ('light.clock' in values) {                                     // a time of day eases too, on a set clock until the hand-over is done
    const h = s => ('light.clock' in s.values ? hours(s.values['light.clock']) : raw('light.clock')), x = h(a);
    setClock(values, design, x + (h(b) - x) * u);
  }
  for (const id of Object.keys(a.overlays).concat(Object.keys(b.overlays))) {
    const x = a.overlays[id] || unsaid, y = b.overlays[id] || unsaid;
    overlays[id] = { alpha: x.alpha + (y.alpha - x.alpha) * u, paused: y.paused };
  }
  return { values: values, overlays: overlays, face: null };
}
const wrap180 = d => ((d + 180) % 360 + 360) % 360 - 180;
// Seconds each hand-over between states takes.
const END = 0.6, SKIP = 0.4, AWAY = 0.4, BACK = 0.8;

function init(ctx) {
  const opts = ctx.options || {}, manual = opts.timeline === 'manual', canvas = ctx.canvas;
  // idle: nothing to play, or (manual) not asked to yet. playing. paused: held, by pause() or seek(), or in a loop
  // while a visitor hovers or drags. waiting: the visitor has left and the Delay pause is running. returning: easing
  // back into the timeline. ended: over; the design shows.
  let state = 'idle', t = 0, dead = false;
  let shown = { values: {}, overlays: {} };                         // what is overridden now
  let blend = null;                                                 // a hand-over under way: { from, to(), dur, e, then }
  let away = false, resumeAt = 0, wait = 0, inputs = ctx.state().inputs;   // a loop's pause for a visitor
  let turn = null;                                                  // the rotation under way, and where the globe faced when it began
  let ownOpacity = '', saidState = '', saidT = -1, sought = false;  // sought: seek() moved time since the last frame

  const tl = () => ctx.design().timeline;
  const live = () => { const x = tl(); return x.enabled && x.keyframes.length > 0; };
  const at = time => stateAt(tl(), ctx.design(), time);
  // At rest the design shows. After Once, every overlay stays as the timeline left it; a loop has no last frame to
  // rest on, so its overlays all show.
  const rest = () => ({ values: {}, overlays: live() && tl().play !== 'loop' ? at(duration(tl())).overlays : {}, face: null });

  function apply(s) {
    for (const k in shown.values) if (!(k in s.values)) ctx.override(k, undefined);
    for (const k in s.values) if (shown.values[k] !== s.values[k]) ctx.override(k, s.values[k]);
    for (const id in shown.overlays) if (!(id in s.overlays)) ctx.override('overlay:' + id, undefined);
    for (const id in s.overlays) {
      const a = shown.overlays[id], b = s.overlays[id];
      if (!a || a.alpha !== b.alpha || a.paused !== b.paused) ctx.override('overlay:' + id, b);
    }
    const was = shown.values.opacity, o = s.values.opacity;          // the canvas keeps its own opacity under the fade
    if (o !== was) {
      if (was === undefined) ownOpacity = canvas.style.opacity;
      canvas.style.opacity = o === undefined ? ownOpacity : (ownOpacity === '' ? 1 : +ownOpacity) * o;
    }
    shown = s;
  }
  function say() {
    if (dead || !opts.onTimeline || (state === saidState && Math.abs(t - saidT) < 0.1)) return;
    saidState = state; saidT = t;
    try { opts.onTimeline({ state: state, t: t, duration: live() ? duration(tl()) : 0 }); } catch (e) { console.error(e); }
  }
  function set(next) { if (next !== state) { state = next; say(); } }
  function handOver(to, dur, then) { const s = ctx.state(); blend = { from: shown, to: to, dur: dur, e: 0, then: then, lat: s.lat, lon: s.lon }; }
  // Turns the globe along a rotation keyframe: from its from, or from wherever the globe faced when the keyframe began.
  // settle: time has moved on past a keyframe that a frame never showed the end of, so the globe lands on its target.
  function face(f, settle) {
    const aim = u => ctx.view(turn.lat + (turn.to.lat - turn.lat) * u, turn.lon + wrap180(turn.to.lon - turn.lon) * u, true);
    if (!f || !turn || turn.id !== f.id) {
      if (turn && settle && turn.u < 1 && t > turn.t) aim(1);
      turn = null;
      if (!f) return;
      const s = ctx.state();
      turn = f.from ? { id: f.id, lat: f.from.lat, lon: f.from.lon } : { id: f.id, lat: s.lat, lon: s.lon };
    }
    turn.to = f.to; turn.u = f.u; turn.t = t;
    aim(f.u);
  }
  const stillNow = () => ctx.state().still;

  const api = {
    play() {
      if (dead || !live() || stillNow()) return;
      if (state === 'ended' || t >= duration(tl())) t = 0;
      blend = null; away = false; set('playing'); ctx.wake();
    },
    pause() { if (state === 'playing' || state === 'waiting' || state === 'returning') { blend = null; away = false; set('paused'); } },
    // Shows the timeline at a time, held there. At its end or past it, the timeline is over.
    seek(seconds) {
      if (dead || !live()) return;
      const d = duration(tl());
      blend = null; away = false;
      t = clamp(+seconds || 0, 0, d); sought = true;
      set(t >= d ? 'ended' : 'paused'); say(); ctx.wake();
    },
    restart() { t = duration(tl()); api.play(); },
    state: () => ({ state: state, t: t, duration: live() ? duration(tl()) : 0 })
  };

  // Before the first frame: an intro must not flash the finished design first.
  if (live()) {
    if (stillNow()) { t = duration(tl()); state = 'ended'; apply(rest()); }
    else if (manual) apply(rest());
    else { state = 'playing'; apply(at(0)); }
    say();
  }

  return {
    api: { timeline: api },
    frame(dt) {
      if (!live()) {                                                 // no timeline any more: everything it held is let go
        apply({ values: {}, overlays: {} });
        blend = null; away = false; t = 0; set('idle');
        return false;
      }
      const s = ctx.state(), d = duration(tl()), loop = tl().play === 'loop';
      const busy = s.hovering || s.dragging, poked = s.inputs !== inputs;
      let ran = false;                                               // the timeline itself moved time on in this frame
      inputs = s.inputs;
      if (s.still) { blend = null; t = d; apply(rest()); set('ended'); return false; }   // reduced motion: straight to the End state
      if (state === 'idle' && !manual) set('playing');               // a timeline given to a running globe
      if (!manual) {
        if (!loop) {
          if (away || (state === 'playing' && (s.dragging || poked))) { away = false; t = d; set('ended'); handOver(rest, SKIP); }   // a visitor takes over, or had a loop paused when it became Once
        } else if (state === 'playing' || state === 'returning') {
          if (busy || poked) { if (state === 'playing') resumeAt = t; away = true; set('paused'); handOver(rest, AWAY); }
        } else if (state === 'paused' && away && !busy) { wait = tl().delayPause; set('waiting'); }
        else if (state === 'waiting') {
          if (busy) set('paused');
          else if (poked) wait = tl().delayPause;
          else if ((wait -= dt) <= 0) { set('returning'); handOver(() => at(resumeAt), BACK, () => { t = resumeAt; away = false; set('playing'); }); }
        }
      }
      if (state === 'playing' && !blend) {
        t += dt; ran = true;
        if (t >= d) {
          t = d;
          if (loop) { resumeAt = 0; set('returning'); handOver(() => at(0), BACK, () => { t = 0; set('playing'); }); }
          else { set('ended'); handOver(rest, END); }
        }
      }
      let out;
      if (blend) {
        blend.e += dt;
        const u = blend.dur > 0 ? Math.min(1, blend.e / blend.dur) : 1, to = blend.to();
        const k = u * u * (3 - 2 * u), f = to.face, a = f && (turn && turn.id === f.id ? turn : f.from || (f.u >= 1 ? blend : null));
        out = u >= 1 ? to : mixStates(blend.from, to, k, ctx.design());
        if (a) {                                                     // the view eases to where the timeline will have it, the short way round
          const lat = a.lat + (f.to.lat - a.lat) * f.u, lon = a.lon + wrap180(f.to.lon - a.lon) * f.u;
          ctx.view(blend.lat + (lat - blend.lat) * k, blend.lon + wrap180(lon - blend.lon) * k, true);
        }
        if (u >= 1) { const then = blend.then; blend = null; if (then) then(); }
      } else out = state === 'playing' || (state === 'paused' && !away) ? at(t) : rest();
      apply(out);
      const mine = state === 'playing' || (state === 'paused' && !away);
      if (!away) face(mine ? out.face : null, mine || ran || sought);  // through a visitor's pause the rotation under way keeps its starting point
      sought = false;
      say();
      return !!blend || state === 'playing' || state === 'waiting';
    },
    destroy() {
      dead = true; blend = null;
      if (shown.values.opacity !== undefined) canvas.style.opacity = ownOpacity;
    }
  };
}

G.timeline = { CITIES: CITIES, util: { ease: ease, resolve: resolve, duration: duration, isInstant: isInstant, stateAt: stateAt, designValue: designValue } };
G.use({ name: 'timeline', init: init });
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
