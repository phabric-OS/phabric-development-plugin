/* Flare module: the Atmospheric Flare, a glow that stays outside the globe's edge and has a motion of its own
 * (docs/specs/2026-12-11-globe-atmospheric-flare-design.md). Optional: an export carries this block only when a design
 * has its flare on. It registers itself with the engine and touches no DOM.
 * Two halves. Signals: plain functions that turn the settings, a clock and the seed into a few numbers per frame.
 * Field: one fragment shader that turns those numbers into the picture, and cuts it off at the globe's edge. */
(function (root) {
'use strict';
const G = root.AnimatedGlobe;
if (!G) return;

// The index is the shader's motion number.
const MOTIONS = Object.freeze(['none', 'flicker', 'breathe', 'solar', 'aurora', 'wind', 'pulse']);
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
// v moved towards target by dt / seconds, never past it.
const ramp = (v, target, dt, seconds) => (seconds > 0 ? (v < target ? Math.min(target, v + dt / seconds) : Math.max(target, v - dt / seconds)) : target);

/* ------------------------------------------------------------------ *
 * Signals: pure. Nothing is kept from one call to the next, so a motion
 * can be stopped, resumed and replayed, and a test can pin the clock.
 * ------------------------------------------------------------------ */
// A number from 0 up to 1 out of three whole numbers: the same in, the same out. Every random choice comes from here.
function rnd(a, b, c) {
  let h = Math.imul(a | 0, 0x9E3779B1) ^ Math.imul(b | 0, 0x85EBCA6B) ^ Math.imul(c | 0, 0xC2B2AE35);
  h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D); h = Math.imul(h ^ (h >>> 12), 0x297A2D39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
// Smooth noise of t, 0..1: a random number at every whole t, eased between them.
function noise(seed, salt, t) {
  const i = Math.floor(t), f = t - i, a = rnd(seed, salt, i);
  return a + (rnd(seed, salt, i + 1) - a) * f * f * (3 - 2 * f);
}
// The sun's side as a unit vector on the screen, or null when it has none (off, or almost straight behind or in front).
function side(sun) {
  const l = sun ? Math.hypot(sun[0], sun[1]) : 0;
  return l > 0.15 ? [sun[0] / l, sun[1] / l] : null;
}

const SLOT = 0.5, LIFE = 4;                                          // clock seconds: one slot, and the longest an eruption lasts
// The eruptions in flight at a clock time, youngest first, at most six. Time is cut into slots; a slot has one eruption
// or none, and everything about it comes from the seed and the slot's number.
//   id: the slot.  angle: radians, 0 up, clockwise.  width: half-width in radians.  age: 0..1 of its life.
//   size: peak height in radii.  kind: 0 a jet, 1 a loop.
// sun: [x, y, z] in view space, or null. With a sun that has a side, more of them start on that side.
function events(flare, clock, sun) {
  const e = flare.eruptions, out = [];
  if (!(e > 0)) return out;
  // seconds between eruptions, on average: 12 at 0.1, 1 at 1, and without end towards 0
  const chance = SLOT / (e < 0.1 ? 1.2 / e : Math.pow(12, (1 - e) / 0.9)), s = side(sun), last = Math.floor(clock / SLOT);
  for (let n = last; n >= last - LIFE / SLOT - 1 && out.length < 6; n--) {
    if (rnd(flare.seed, 1, n) >= chance) continue;
    const age = (clock - (n + rnd(flare.seed, 2, n)) * SLOT) / (2 + 2 * rnd(flare.seed, 3, n));
    if (age < 0 || age >= 1) continue;
    const kind = rnd(flare.seed, 4, n) < 1 / 3 ? 1 : 0, size = (0.1 + 0.5 * flare.eruptionSize) * (0.45 + 0.55 * rnd(flare.seed, 5, n));
    let angle = rnd(flare.seed, 6, n) * TAU;
    if (s) { const d = angle - Math.PI; angle = Math.atan2(s[0], s[1]) + d * Math.abs(d) / Math.PI; }   // squeezed towards the sun's side
    out.push({ id: n, angle: ((angle % TAU) + TAU) % TAU, width: kind ? size * (0.6 + 0.5 * rnd(flare.seed, 7, n)) : 0.03 + 0.05 * rnd(flare.seed, 7, n),
      age: age, size: size, kind: kind });
  }
  return out;
}

// The numbers the shader needs for one frame.
//   motion: its number.  gain: brightness of the whole ring.  reach: how far the whole ring reaches.
//   k: strength x w, how much happens.  wind: a unit vector, where the wind blows to.
//   rings: the phase (0..1) of each ring in flight.  events: the eruptions in flight.
// w: the events weight, 0 at rest and 1 in full motion. With k at 0 gain and reach are 1, and no ring or eruption flies.
// sun: [x, y, z] in view space when the flare respects a sun that is on, else null.
function signals(flare, clock, w, sun) {
  const name = flare.motion, k = flare.strength * w, seed = flare.seed, a = flare.angle * Math.PI / 180, s = name === 'wind' && side(sun);
  const out = { motion: Math.max(MOTIONS.indexOf(name), 0), gain: 1, reach: 1, k: k, w: w, detail: flare.detail,
    wind: s ? [-s[0], -s[1]] : [Math.sin(a), Math.cos(a)], rings: [], events: [] };
  if (!(k > 0)) return out;
  if (name === 'flicker') {
    // a candle: a slow drift, a fast faint tremble, and now and then a gutter
    const gutter = clamp((noise(seed, 13, clock * 3) - 0.8) / 0.2, 0, 1);
    out.gain = clamp(1 + k * ((noise(seed, 11, clock * 1.3) - 0.65) * 0.6 + (noise(seed, 12, clock * 7) - 0.5) * 0.14 - gutter * gutter * (3 - 2 * gutter) * 0.5), 1 - k, 1.25);
    out.reach = 1 + (out.gain - 1) * 0.35;                           // the flame shortens as it dims
  } else if (name === 'breathe') {
    const b = -Math.cos(clock / 4 * TAU) / 2;                        // -0.5 breathed out, 0.5 breathed in
    out.gain = 1 + k * b * 0.8; out.reach = 1 + k * b;
  } else if (name === 'pulse') {
    const n = 1 + Math.round(flare.detail * 3);
    for (let i = 0; i < n; i++) { const p = (clock / 2.4 + i / n) % 1; out.rings.push(p); out.gain += k * 0.45 * Math.exp(-p * 9); }   // the rim brightens as each one leaves
  } else if (name === 'solar') {
    out.events = events(flare, clock, sun);
    for (const e of out.events) out.gain += k * e.size * Math.min(e.age * 25, 1) * Math.exp(-e.age * 5);   // a quick flash that decays slowly
    out.gain = Math.min(out.gain, 1.5);
  }
  return out;
}

// The farthest the flare can draw, in radii beyond the edge: the quad is sized from it. under: whether the under glow
// shows (the design's word, unless given: it is still fading out for a moment after it is switched off).
function extent(flare, under) {
  const T = flare.thickness, m = flare.motion;
  let far = T * (m === 'flicker' ? 1.1 : m === 'breathe' ? 1.05 + 0.5 * flare.strength : m === 'solar' ? 1 + 1.8 * flare.detail : m === 'aurora' ? 2.2 : m === 'wind' ? 3 : m === 'pulse' ? 1.75 : 1);
  if (m === 'solar' && flare.eruptions > 0) far = Math.max(far, (0.1 + 0.5 * flare.eruptionSize) * 1.6);   // a jet's head travels on past its peak
  if (under === undefined ? flare.underGlow : under) far = Math.max(far, 0.08 + 2.1 * T);
  return Math.max(far, 0.1);                                         // the rim line is a tenth of a radius at its longest
}

/* ------------------------------------------------------------------ *
 * Field: the shader. q is a pixel's place in globe radii from the center,
 * d its distance, h its height above the edge, x that height in halo
 * thicknesses. The glow is Atmosphere's recipe without its fade-in
 * towards the edge: a halo plus a tight line at the rim, lit by the sun
 * as far as the flare respects it, and a pool of light below.
 * The edge mask is one minus the coverage the surface shader gives the
 * disc's own edge, so the two meet along one antialiased ring. It is
 * applied once, last, to everything: nothing is added after it.
 * ------------------------------------------------------------------ */
const VS = `#version 300 es
layout(location = 0) in vec2 aCorner;
uniform vec4 uRect;
void main() { gl_Position = vec4(uRect.xy + aCorner * uRect.zw, 0.0, 1.0); }`;
// uLook: strength, thickness, how fast the halo falls away, gradient. uUnder: where the under glow pools (x, y) and how
// much of it. uSun: the sun in view space, and how far the flare respects it. uSig: gain, reach, k, detail (signals).
const FS = `#version 300 es
precision highp float;
uniform vec2 uCenter;
uniform float uRadius;
uniform vec3 uCol, uColIn, uUnder;
uniform vec4 uLook, uSun, uSig;
out vec4 o;
void main() {
  vec2 q = (gl_FragCoord.xy - uCenter) / uRadius;
  float d = length(q), mask = clamp((d - 1.0) * uRadius + 0.5, 0.0, 1.0);
  if (mask <= 0.0) { o = vec4(0.0); return; }
  vec2 dir = q / d;
  float h = max(d - 1.0, 0.0), T = uLook.y, x = h / (T * uSig.y), fade = max(1.0 - x, 0.0);
  float glow = 0.78 * fade * fade * exp(-uLook.z * x) + 0.4 * exp(-h / 0.014);
  float lit = mix(1.0, mix(0.1, 1.3, smoothstep(-0.35, 0.65, dot(dir, uSun.xy))) + 0.35 * max(-uSun.z, 0.0), uSun.w);
  float under = pow(max(1.0 - max(length(q - uUnder.xy * (0.1 + 0.3 * T)) - 0.92, 0.0) / (T * 1.8 + 0.06), 0.0), 2.5) * uUnder.z
    * mix(1.0, 0.25 + 0.75 * smoothstep(-0.6, 0.4, dot(dir, uUnder.xy)), uSun.w);
  float a = clamp(uLook.x * (glow * lit * uSig.x + under), 0.0, 1.0);
  vec3 c = mix(uCol, uColIn, uLook.w * (1.0 - smoothstep(0.0, 0.35, x)));
  float grain = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0 * smoothstep(0.0, 0.004, a);
  o = vec4(c * a + grain, a) * mask;
}`;
const UNIFORMS = ['uRect', 'uCenter', 'uRadius', 'uCol', 'uColIn', 'uLook', 'uUnder', 'uSun', 'uSig'];
// Seconds each switch takes to ease: the whole flare, its gradient, its under glow, how far it respects the sun.
const EASE = { on: 0.45, grad: 0.3, under: 0.4, sun: 0.4 };

/* ------------------------------------------------------------------ *
 * Running
 * ------------------------------------------------------------------ */
function init(ctx) {
  const gl = ctx.gl, sw = {}, u = {};
  let prog = null, failed = false, first = true;
  // Moves every switch towards what the design asks (at once on the first call, and for a visitor who asks for
  // reduced motion). True when one moved, so the frame in which it arrives is drawn too.
  function ease(dt) {
    const c = ctx.config(), f = c.flare, now = first || ctx.state().still, to = { on: f.enabled, grad: f.gradient, under: f.underGlow, sun: f.respectSun && c.light.enabled };
    let busy = false;
    for (const k in EASE) { const was = sw[k]; sw[k] = ramp(was || 0, to[k] ? 1 : 0, dt, now ? 0 : EASE[k]); if (sw[k] !== was) busy = true; }
    first = false;
    return busy;
  }
  // The program is built the first time the flare is drawn. If it does not build, the flare is off for this globe,
  // and the console says so once.
  function build() {
    try {
      const make = (type, src) => { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); return sh; };
      const vs = make(gl.VERTEX_SHADER, VS), fs = make(gl.FRAGMENT_SHADER, FS), p = gl.createProgram();
      gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
      const why = gl.getProgramParameter(p, gl.LINK_STATUS) ? '' : gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(p) || 'no log';
      gl.deleteShader(vs); gl.deleteShader(fs);
      if (why) { gl.deleteProgram(p); throw new Error(why); }
      prog = p;
      for (const n of UNIFORMS) u[n] = gl.getUniformLocation(p, n);
    } catch (err) {
      failed = true;
      if (!gl.isContextLost()) console.error('Globe module "flare" could not build its shader, so this globe goes without its flare:', err);
    }
    return !!prog;
  }
  ease(0);
  return {
    frame(dt) { return ease(dt); },
    // Under the globe, over the atmosphere: one quad around all the flare can reach, clipped to the canvas. The engine
    // has its unit quad bound and blends "over"; this changes the program in use and nothing else.
    under() {
      const c = ctx.config(), f = c.flare, s = ctx.state();
      if (failed || !(sw.on > 0 && f.intensity > 0) || (!prog && !build())) return;
      const far = s.R * (1 + extent(f, sw.under > 0)) + 2, x0 = Math.max(s.cx - far, 0), x1 = Math.min(s.cx + far, s.W), y0 = Math.max(s.cy - far, 0), y1 = Math.min(s.cy + far, s.H);
      if (x1 <= x0 || y1 <= y0) return;
      const sun = s.sunView, sig = signals(f, 0, 0, sw.sun > 0 ? sun : null), set = (n, ...v) => gl['uniform' + v.length + 'f'](u[n], ...v);
      // the under glow pools straight down, or towards the sun as far as the flare respects it (as Atmosphere's does)
      let ux = sun[0] * sw.sun, uy = sw.sun - 1 + sun[1] * sw.sun;
      const ul = Math.hypot(ux, uy);
      if (ul < 0.05) { ux = 0; uy = -1; } else { ux /= ul; uy /= ul; }
      gl.useProgram(prog);
      set('uRect', (x0 + x1) / s.W - 1, (y0 + y1) / s.H - 1, (x1 - x0) / s.W, (y1 - y0) / s.H);
      set('uCenter', s.cx, s.cy); set('uRadius', s.R);
      set('uCol', ...ctx.color('flare')); set('uColIn', ...ctx.color('flareInner'));
      set('uLook', f.intensity * sw.on, f.thickness, 9 - 7.8 * f.softness, sw.grad);
      set('uUnder', ux, uy, sw.under); set('uSun', sun[0], sun[1], sun[2], sw.sun);
      set('uSig', sig.gain, sig.reach, sig.k, sig.detail);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    restore() { prog = null; failed = false; },                      // the program went with the old context
    // The engine cannot delete a module's program, and a canvas the page lent keeps its context.
    destroy() { if (prog && !gl.isContextLost()) gl.deleteProgram(prog); prog = null; }
  };
}

G.flare = { MOTIONS: MOTIONS, util: { signals: signals, events: events, extent: extent, ramp: ramp } };
G.use({ name: 'flare', init: init });
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
