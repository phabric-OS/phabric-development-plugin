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
// 0 to 1 with an eased start and end.
const smooth = v => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));
// Smooth noise of t, 0..1: a random number at every whole t, eased between them.
function noise(seed, salt, t) {
  const i = Math.floor(t), a = rnd(seed, salt, i);
  return a + (rnd(seed, salt, i + 1) - a) * smooth(t - i);
}
// The sun's side as a unit vector on the screen, or null when it has none (off, or almost straight behind or in front).
function side(sun) {
  const l = sun ? Math.hypot(sun[0], sun[1]) : 0;
  return l > 0.15 ? [sun[0] / l, sun[1] / l] : null;
}

const SLOT = 0.5, LIFE = 4;                                          // clock seconds: one slot, and the longest an eruption lasts
// The eruptions in flight at a clock time, youngest first, at most six. Time is cut into slots; a slot has one eruption
// or none, and everything about it comes from the seed and the slot's number. The seventh is dropped: one that would
// start while six older ones burn never starts, so none is cut short to make room. Older ones that were dropped
// themselves count too, which keeps the rule a matter of the eight slots before it and of nothing else.
//   id: the slot.  angle: radians, 0 up, clockwise.  width: half-width in radians.  age: 0..1 of its life.
//   size: peak height in radii.  kind: 0 a jet, 1 a loop.
// sun: [x, y, z] in view space, or null. With a sun that has a side, more of them start on that side.
function events(flare, clock, sun) {
  const e = flare.eruptions, out = [];
  if (!(e > 0)) return out;
  // seconds between eruptions, on average: 12 at 0.1, 1 at 1, and without end towards 0
  const chance = SLOT / (e < 0.1 ? 1.2 / e : Math.pow(12, (1 - e) / 0.9)), s = side(sun), last = Math.floor(clock / SLOT);
  // a slot's eruption: whether it has one, when it starts, how long it lasts
  const has = n => rnd(flare.seed, 1, n) < chance, from = n => (n + rnd(flare.seed, 2, n)) * SLOT, life = n => 2 + 2 * rnd(flare.seed, 3, n);
  for (let n = last; n >= last - LIFE / SLOT - 1; n--) {
    if (!has(n)) continue;
    const t0 = from(n), age = (clock - t0) / life(n);
    if (age < 0 || age >= 1) continue;
    let older = 0;
    for (let m = n - LIFE / SLOT; m < n; m++) if (has(m) && from(m) + life(m) > t0) older++;
    if (older >= 6) continue;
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
//   calm: 1 up to speed 1, then 1 / speed. The parts that change fastest are damped by it, so that a higher speed
//   makes the motion quicker and never a strobe: no step from one frame to the next grows with the speed.
// w: the events weight, 0 at rest and 1 in full motion. With k at 0 gain and reach are 1, and no ring or eruption flies.
// sun: [x, y, z] in view space when the flare respects a sun that is on, else null.
function signals(flare, clock, w, sun) {
  const name = flare.motion, k = flare.strength * w, seed = flare.seed, a = flare.angle * Math.PI / 180, s = name === 'wind' && side(sun);
  const calm = Math.min(1, 1 / (flare.speed || 1));
  const out = { motion: Math.max(MOTIONS.indexOf(name), 0), gain: 1, reach: 1, k: k, w: w, detail: flare.detail, calm: calm,
    wind: s ? [-s[0], -s[1]] : [Math.sin(a), Math.cos(a)], rings: [], events: [] };
  if (!(k > 0)) return out;
  if (name === 'flicker') {
    // A candle: a slow drift, a fast faint tremble, and now and then a gutter. One slot of time in four has a gutter:
    // a dip that falls in 0.15 s and recovers in a third of a second.
    const n = Math.floor(clock / 0.9), t = clock - (n + rnd(seed, 14, n) * 0.4) * 0.9;
    const dip = rnd(seed, 13, n) < 0.25 ? (0.3 + 0.2 * rnd(seed, 15, n)) * (t < 0.15 ? smooth(t / 0.15) : 1 - smooth((t - 0.15) / 0.33)) : 0;
    out.gain = clamp(1 + k * ((noise(seed, 11, clock * 1.3) - 0.6) * 0.45 + calm * ((noise(seed, 12, clock * 7) - 0.5) * 0.12 - dip)), 1 - k, 1.25);
    out.reach = 1 + (out.gain - 1) * 0.35;                           // the flame shortens as it dims
  } else if (name === 'breathe') {
    const b = -Math.cos(clock / 4 * TAU) / 2;                        // -0.5 breathed out, 0.5 breathed in
    out.gain = 1 + k * b * 0.8; out.reach = 1 + k * b;
  } else if (name === 'pulse') {
    // The rim brightens as each ring leaves: up to its peak over the first stretch of the ring's way (a tenth of a
    // second at speed 1 and above), then away. Past two rings a second the flash shrinks with the cube of the rate, so
    // rings that leave often flash faintly.
    const n = 1 + Math.round(flare.detail * 3), rate = n * (flare.speed || 1) / 2.4, flash = 0.45 * (rate > 2 ? Math.pow(2 / rate, 3) : 1), up = 1 / (24 * calm);
    for (let i = 0; i < n; i++) { const p = (clock / 2.4 + i / n) % 1; out.rings.push(p); out.gain += k * flash * (p < up ? p / up : Math.exp((up - p) * 9)); }
  } else if (name === 'solar') {
    out.events = events(flare, clock, sun);
    for (const e of out.events) out.gain += k * e.size * Math.min(e.age * 25, 1) * Math.exp(-e.age * 5);   // a quick flash that decays slowly
    out.gain = Math.min(out.gain, 1.5);
  }
  return out;
}

// The motion's state, one frame on.
//   clock: seconds of motion; it runs only while the flare moves.  w: how much happens, 0 at rest and 1 in full motion.
//   shape: how much of the motion's own structure shows.  shown: the motion being drawn.
// A change of motion fades w and shape out in a quarter of a second, switches, and fades back, so no motion comes or
// goes in one frame. still (reduced motion): the still pose, at once.
function step(st, flare, moving, still, dt) {
  if (still) return { clock: 0, w: 0, shape: 1, shown: flare.motion };
  const same = st.shown === flare.motion, w = ramp(st.w, same && moving ? 1 : 0, dt, same ? 0.5 : 0.25), shape = ramp(st.shape, same ? 1 : 0, dt, 0.25);
  return { clock: st.clock + (moving ? dt * flare.speed : 0), w: w, shape: shape, shown: same || w || shape ? st.shown : flare.motion };
}

// The farthest the flare can draw, in radii beyond the edge: the quad is sized from it. under: whether the under glow
// shows (the design's word, unless given: it is still fading out for a moment after it is switched off).
function extent(flare, under) {
  const T = flare.thickness, m = flare.motion;
  let far = T * (m === 'flicker' ? 1.1 : m === 'breathe' ? 1.05 + 0.5 * flare.strength : m === 'solar' ? 1 + 1.8 * flare.detail : m === 'aurora' ? 2.2 : m === 'wind' ? 3 : m === 'pulse' ? 2 : 1);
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
// uMot: the motion's number, the motion clock, the seed, and how much of the motion's own structure shows.
// uFlow: where the wind blows to (x, y), the design's strength, and calm. uRing: the phase of each ring in flight, or -1.
// uEv: the eruptions in flight, each (angle, half-width or minus a loop's, age, size); size 0 is an empty slot.
// vn: smooth noise, 0..1, that repeats every `per` along x, so it can run round the ring without a seam. The wrap is
// taken half a step off the whole numbers: mod() of a whole multiple of `per` may come back as `per`, not 0, on
// some graphics cards, and the ring would show a seam. The place within a cell is p - floor(p), not fract(p): the two
// can disagree for a pixel that sits exactly on a cell's line, which draws that line. fbm: three octaves of vn.
// Along y the noise repeats every 1080 cells. The clock runs along y, and it starts again every 3600 seconds (uMot):
// each rate the clock is multiplied by makes 3600 seconds a whole number of 1080 cells, in every octave, so the
// picture just after the clock starts again is the one just before. The wind's gusts run along x: 2520 cells, 40 x 63.
//
// Solar flare (motion 3). The corona is noise stretched along the radius and carried outward by the clock, bent by a
// second noise so it boils: it brightens and dims the halo in patches and shortens its reach here and there. The rays
// lengthen the reach, up to 2.8 times, at angles the seed picks. An eruption is a loop or a jet. A loop is a ring
// centered on the edge that grows, then thins: the mask hides its inner half, which leaves an arch. A jet is a tongue
// that narrows to its tip, and a head that starts at the tip, leaves it and travels on as a widening arc.
// Aurora (4): curtains. Their height follows a noise with 6 to 24 swells round the ring (up to 2.2 thicknesses) and
// they are made of fine rays, four to a swell; they drift round, and in motion the rays shimmer and dip. The color
// swings between the two flare colors twice round the ring.
// Solar wind (5): the halo is pressed thin and bright where the wind comes from. Downwind a tail runs out to 3
// thicknesses and narrows as it goes, in streaks that lie along the wind and flow down it; it gusts with strength.
// The sun does not dim the tail.
const FS = `#version 300 es
precision highp float;
uniform vec2 uCenter;
uniform float uRadius;
uniform vec3 uCol, uColIn, uUnder;
uniform vec4 uLook, uSun, uSig, uRing, uMot, uFlow, uEv[6];
out vec4 o;
float hash(vec2 p) { vec3 a = fract(p.xyx * 0.1031 + uMot.z * 0.071); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
float vn(vec2 p, float per) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  float a = mod(i.x + 0.5, per) - 0.5, b = mod(i.x + 1.5, per) - 0.5, c = mod(i.y + 0.5, 1080.0) - 0.5, e = mod(i.y + 1.5, 1080.0) - 0.5;
  return mix(mix(hash(vec2(a, c)), hash(vec2(b, c)), f.x), mix(hash(vec2(a, e)), hash(vec2(b, e)), f.x), f.y);
}
float fbm(vec2 p, float per) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) { s += a * vn(p, per); p *= 2.0; per *= 2.0; a *= 0.5; }
  return s / 0.875;
}
void main() {
  vec2 q = (gl_FragCoord.xy - uCenter) / uRadius;
  float d = length(q), mask = clamp((d - 1.0) * uRadius + 0.5, 0.0, 1.0);
  if (mask <= 0.0) { o = vec4(0.0); return; }
  vec2 dir = q / d;
  int m = int(uMot.x + 0.5);
  float h = max(d - 1.0, 0.0), T = uLook.y, k = uSig.z, gain = uSig.x, reach = uSig.y, tm = uMot.y;
  float ang = atan(q.x, q.y), ring = ang / 6.2832 + 0.5, add = 0.0, core = 0.0, tail = 0.0, hue = 0.0;
  if (m == 1) gain *= 1.0 + k * uSig.w * uFlow.w * 1.3 * (vn(vec2(ring * 9.0, tm * 2.4), 9.0) - 0.55);
  if (m == 3) {
    float S = uFlow.z * uMot.w, y = h / (0.1 + 0.5 * T), r = vn(vec2(ring * 10.0 + tm * 0.025, 0.5), 10.0), far = max(1.0 - h / (T * (1.0 + 1.8 * uSig.w)), 0.0);
    float n = fbm(vec2(ring * 48.0 + 1.6 * vn(vec2(ring * 7.0, y * 0.7 + tm * 0.3), 7.0), y - tm * 0.9), 48.0);
    gain *= 1.0 + S * (n - 0.5);
    add = max(1.5 * n - 0.5 - h / T, 0.0);
    add = 2.5 * S * add * add + uSig.w * uMot.w * r * r * far * far * (0.3 + n);
    for (int i = 0; i < 6; i++) {
      vec4 e = uEv[i];
      if (e.w <= 0.0) continue;
      float t = e.z, s = e.w, up = 1.0 - exp(-t * 6.0), cool = 1.0 - t, v;
      if (e.y < 0.0) {
        vec2 c = vec2(sin(e.x), cos(e.x)), p = q - c;
        v = length(vec2(dot(p, vec2(c.y, -c.x)) / e.y, dot(p, c) / s)) - up + 0.25 * (n - 0.5);
        v = exp(-v * v / ((0.004 * cool + 0.0006) * (0.3 + 1.4 * n))) * min(cool * 2.5, 1.0);
      } else {
        float da = abs(mod(ang - e.x + 0.3 * sin(e.x * 9.0) * h + 3.1416, 6.2832) - 3.1416) / e.y, a = 1.5 + 2.5 * t;
        v = (h - s * (up + 0.4 * t)) / (s * (0.06 + 0.1 * t));
        v = 2.0 * max((0.55 + 0.9 * n) * exp(-da * da) - h / (s * up + 0.0001), 0.0) * cool + 0.4 * exp(-v * v - da * da / (a * a)) * cool;
      }
      v *= min(t * 12.0, 1.0);
      add += k * 1.6 * v;
      core = max(core, v);
    }
  }
  if (m == 4) {
    float per = floor(6.0 + 18.0 * uSig.w), c = vn(vec2((ring + tm * 0.01) * per, tm * 0.3), per), f = vn(vec2((ring - tm * 0.02) * per * 4.0, tm * 1.5), per * 4.0);
    add = uMot.w * (0.3 + 1.2 * f * f) * pow(max(1.0 - h / (T * (0.5 + 1.7 * c * (1.0 - 0.4 * k * f))), 0.0), 1.5);
    hue = uMot.w * smoothstep(0.3, 0.7, 0.5 + 0.5 * sin(12.566 * ring + uMot.z + tm * 0.10472));
  }
  if (m == 5) {
    float a = dot(dir, uFlow.xy), lat = q.x * uFlow.y - q.y * uFlow.x, s = vn(vec2(lat * 12.0 + 32.0, dot(q, uFlow.xy) * 1.5 - tm * 1.2), 64.0);
    reach *= mix(1.0, 0.45 + 0.55 * smoothstep(-1.0, 0.3, a), uMot.w);
    gain *= 1.0 + 0.5 * uMot.w * (1.0 - smoothstep(-1.0, 0.2, a));
    tail = uMot.w * smoothstep(0.0, 0.5, a) * (1.0 - smoothstep(0.5, 1.05, abs(lat) * (1.0 + h))) * pow(max(1.0 - h / (3.0 * T), 0.0), 2.0)
      * mix(1.0, 3.0 * s * s, uSig.w) * (1.0 + k * (vn(vec2(tm * 0.7, 9.0), 63.0) - 0.5));
  }
  float x = h / (T * reach), fade = max(1.0 - x, 0.0);
  float glow = 0.78 * fade * fade * exp(-uLook.z * x) + 0.4 * exp(-h / 0.014) + add;
  if (m == 6) for (int i = 0; i < 4; i++) {
    float p = uRing[i], e = (h - p * 1.6 * T) / (T * (0.05 + 0.2 * p));
    if (p >= 0.0) glow += k * min(p * 24.0 * uFlow.w, 1.0) * (1.0 - p) * (1.0 - p) * exp(-e * e);
  }
  float lit = mix(1.0, mix(0.1, 1.3, smoothstep(-0.35, 0.65, dot(dir, uSun.xy))) + 0.35 * max(-uSun.z, 0.0), uSun.w);
  float under = pow(max(1.0 - max(length(q - uUnder.xy * (0.1 + 0.3 * T)) - 0.92, 0.0) / (T * 1.8 + 0.06), 0.0), 2.5) * uUnder.z
    * mix(1.0, 0.25 + 0.75 * smoothstep(-0.6, 0.4, dot(dir, uUnder.xy)), uSun.w);
  float a = clamp(uLook.x * ((glow * lit + tail) * gain + under), 0.0, 1.0);
  vec3 c = mix(uCol, uColIn, max(uLook.w * max((1.0 - smoothstep(0.0, 0.35, x)) * min(gain, 1.0), min(core, 1.0)), hue));
  float grain = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0 * smoothstep(0.0, 0.004, a);
  o = vec4(c * a + grain, a) * mask;
}`;
const UNIFORMS = ['uRect', 'uCenter', 'uRadius', 'uCol', 'uColIn', 'uLook', 'uUnder', 'uSun', 'uSig', 'uMot', 'uFlow', 'uRing', 'uEv'];
// Seconds each switch takes to ease: the whole flare, its gradient, its under glow, how far it respects the sun.
const EASE = { on: 0.45, grad: 0.3, under: 0.4, sun: 0.4 };

/* ------------------------------------------------------------------ *
 * Running
 * ------------------------------------------------------------------ */
function init(ctx) {
  const gl = ctx.gl, sw = {}, u = {};
  let prog = null, failed = false, first = true, st = { clock: 0, w: 0, shape: 1, shown: ctx.config().flare.motion };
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
    // True while the picture changes, so the engine keeps drawing; a flare at rest costs nothing. The flare moves by
    // the rule the markers and arcs follow: while Preview is on or the pointer is over the globe, and never for a
    // visitor who asks for reduced motion. With nothing to see, or nothing that moves, the clock stands still.
    frame(dt) {
      const c = ctx.config(), f = c.flare, s = ctx.state(), busy = ease(dt), was = st;
      if (!(sw.on > 0 && f.intensity > 0)) st = { clock: st.clock, w: 0, shape: 1, shown: f.motion };
      else st = step(st, f, !!(c.globe.preview || s.hovering || s.dragging) && f.strength > 0 && f.motion !== 'none', s.still, dt);
      return busy || st.clock !== was.clock || st.w !== was.w || st.shape !== was.shape || st.shown !== was.shown;
    },
    // Under the globe, over the atmosphere: one quad around all the flare can reach, clipped to the canvas. The engine
    // has its unit quad bound and blends "over"; this changes the program in use and nothing else.
    under() {
      const c = ctx.config(), f = c.flare, s = ctx.state();
      if (failed || !(sw.on > 0 && f.intensity > 0) || (!prog && !build())) return;
      // 'flareClock', when another module (or a test) sets it, is the clock, in full motion
      const pin = ctx.value('flareClock'), now = typeof pin === 'number' && !s.still ? { clock: pin, w: 1, shape: 1, shown: f.motion } : st;
      const fx = now.shown === f.motion ? f : Object.assign({}, f, { motion: now.shown });   // midway through a change of motion, the one still shown
      const far = s.R * (1 + Math.max(extent(f, sw.under > 0), extent(fx, false))) + 2, x0 = Math.max(s.cx - far, 0), x1 = Math.min(s.cx + far, s.W), y0 = Math.max(s.cy - far, 0), y1 = Math.min(s.cy + far, s.H);
      if (x1 <= x0 || y1 <= y0) return;
      const sun = s.sunView, sig = signals(fx, now.clock, now.w, sw.sun > 0 ? sun : null), set = (n, ...v) => gl['uniform' + v.length + 'f'](u[n], ...v);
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
      set('uMot', sig.motion, now.clock % 3600, f.seed, now.shape);   // the shader's clock stays small, so its noise stays fine
      set('uFlow', sig.wind[0], sig.wind[1], f.strength, sig.calm);
      set('uRing', ...[0, 1, 2, 3].map(i => (i < sig.rings.length ? sig.rings[i] : -1)));
      const ev = new Float32Array(24);
      sig.events.forEach((e, i) => ev.set([e.angle, e.kind ? -e.width : e.width, e.age, e.size * sig.w], i * 4));
      gl.uniform4fv(u.uEv, ev);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    restore() { prog = null; failed = false; },                      // the program went with the old context
    // The engine cannot delete a module's program, and a canvas the page lent keeps its context.
    destroy() { if (prog && !gl.isContextLost()) gl.deleteProgram(prog); prog = null; }
  };
}

G.flare = { MOTIONS: MOTIONS, util: { signals: signals, events: events, extent: extent, ramp: ramp, step: step } };
G.use({ name: 'flare', init: init });
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
