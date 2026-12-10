/* Draw module: draws the globe in front of the visitor, for a timeline's draw keyframes (docs/specs/2026-12-09-globe-draw-intro-design.md).
 * Optional: an export carries this block only when a design has a draw keyframe. It registers itself with the engine
 * and touches no DOM. The timeline says how much is drawn and in which style, as the overrides 'draw' (0..1) and
 * 'drawStyle'; this module turns them into uniforms for three of the engine's shaders, which it changes as they are
 * compiled. Every uniform means "hidden", so all zeros is the finished globe. */
(function (root) {
'use strict';
const G = root.AnimatedGlobe;
if (!G) return;

const STYLES = Object.freeze(['line', 'spiral', 'stipple', 'sweep', 'poles', 'ripple', 'scatter']);
const MASKS = ['spiral', 'sweep', 'poles', 'ripple', 'scatter'];   // revealed by place on the sphere: mask mode 1..5
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);

// Which layers of ink a design shows, by the engine's own rules.
function layers(c) {
  const s = c.land.style;
  return { grid: !!c.globe.grid, coast: s !== 'dots' && (s === 'outline' || s === 'dotsOutline' || !!c.land.outline), dots: s === 'dots' || s === 'dotsOutline' || s === 'halftone' };
}

// What is drawn at an amount (0 nothing, 1 the finished design), every number 0..1 with 1 = shown:
//   rim, grid, coast: how much of the rim circle, of the grid segments and of the coastline segments, in buffer order
//   dots:             how far down the dot lattice, from the north pole
//   fade:             an opacity for grid (with the rim), coast, dots and fill (fill patterns, city lights)
//   mode, p:          for the styles that reveal by place on the sphere, which one (1..5) and how far along
// 'line' and 'stipple' run in phases that share the amount by weight; a phase the design has no layer for is skipped.
function plan(style, amount, has) {
  const a = typeof amount === 'number' && amount < 1 ? Math.max(amount, 0) : 1;
  const out = { rim: 1, grid: 1, coast: 1, dots: 1, fade: { grid: 1, coast: 1, dots: 1, fill: 1 }, mode: 0, p: 1 };
  if (a >= 1) return out;
  const m = MASKS.indexOf(style);
  if (m >= 0) { out.mode = m + 1; out.p = a; return out; }
  const phases = style === 'stipple' ? [['dots', has.dots ? 7 : 0], ['rest', 3]]
    : has.grid || has.coast ? [['rim', has.grid ? 1 : 0], ['grid', has.grid ? 4 : 0], ['coast', has.coast ? 5 : 0], ['rest', 1.5]]
    : [['dots', has.dots ? 8.5 : 0], ['rest', 1.5]];
  let total = 0, before = 0, rest = 1;
  for (const p of phases) total += p[1];
  for (const p of phases) {
    if (!p[1]) continue;
    const v = clamp01((a * total - before) / p[1]);
    before += p[1];
    if (p[0] === 'rest') rest = v; else out[p[0]] = v;
  }
  // whatever has no phase of its own fades in with the rest
  for (const k in out.fade) if (!phases.some(p => p[0] === k && p[1] > 0)) out.fade[k] = rest;
  return out;
}

/* ------------------------------------------------------------------ *
 * The shader patch
 * ------------------------------------------------------------------ */
// When a point of the sphere is reached (0..1) and whether it is drawn yet, for the styles that reveal by place.
// g is in globe space, so ink that is drawn turns with the globe.
const MASK_GLSL = `
uniform vec4 uDrawK, uDrawM;
uniform vec3 uDrawC;
float drawM(vec3 g) {
  int m = int(uDrawM.x + 0.5);
  if (m == 0) return 1.0;
  float u = atan(g.x, g.z) / TAU + 0.5, v = 0.5 - asin(clamp(g.y, -1.0, 1.0)) / PI, t, w = 0.014;   // w: how soft the edge is
  if (m == 1) { t = (floor(v * 8.0 - u) + u + 1.0) / 9.0; w = 0.002; }     // spiral: one ribbon of 8 turns, north to south
  else if (m == 2) { t = fract(u - uDrawM.w); w = 0.007; }                 // sweep: east from the start meridian
  else if (m == 3) t = v;                                                  // poles: north to south
  else if (m == 4) t = acos(clamp(dot(g, uDrawC), -1.0, 1.0)) / PI;        // ripple: out from the centre
  else { t = hash3(floor((g + g.yzx * 0.37) * 6.0 + 0.5)); w = 0.12; }     // scatter: slanted patches, each at its own time
  if (m == 2 || m == 4) t = t < 0.5 ? t * 1.4 : 0.4 + t * 0.6;             // the face in view is the first half of the way: it gets 0.7 of the draw
  return clamp(((1.0 - uDrawM.y) * (1.0 + w) - t) / w, 0.0, 1.0);
}
`;
// For each shader: the token only it has, the uniform that shows it is already changed, and [anchor, what replaces it].
// uDrawL: the hidden part of the grid and of the coastlines. uDrawD: of the dot lattice. uDrawK: the hidden opacity of
// grid, coast, dots and fill. uDrawM: mask mode, its hidden progress, the hidden part of the rim, where a sweep starts.
// uDrawC: where a ripple starts. uSet is the engine's: which set of lines is being drawn, and how many.
const SHADERS = [
  { name: 'line', has: 'uniform float uRadius, uHalf, uSide;', mark: 'uDrawL', edits: [
    ['uniform float uRadius, uHalf, uSide;', 'uniform float uRadius, uHalf, uSide;\nuniform vec2 uSet, uDrawL;'],
    // segments past the drawn part go, and the last one ends at the pen
    ['vec3 a = uRot * aA, b = uRot * aB;', 'float dl = (1.0 - (uSet.x < 0.5 ? uDrawL.x : uDrawL.y)) * uSet.y - float(gl_InstanceID);\n  vec3 a = uRot * aA, b = uRot * mix(aA, aB, clamp(dl, 0.0, 1.0));'],
    ['if (a.z * uSide < 0.0 && b.z * uSide < 0.0)', 'if (dl <= 0.0 || (a.z * uSide < 0.0 && b.z * uSide < 0.0))']
  ] },
  { name: 'dot', has: 'in float aAmp;', mark: 'uDrawD', edits: [
    ['uniform vec3 uSunH;', 'uniform vec3 uSunH;\nuniform float uDrawD;'],
    // land dots (the city lights have no halftone size) below the drawn part of the lattice go
    ['if (zs <= 0.0)', 'if (zs <= 0.0 || (uHalfMax > 0.0 && (1.0 - aPos.y) * 0.5 >= 1.0 - uDrawD))']
  ] },
  { name: 'surface', has: 'uPatMix', mark: 'uDrawK', edits: [
    ['void main() {', MASK_GLSL + 'void main() {'],
    ['vec3 g = n * uRot;', 'vec3 g = n * uRot;\n  float dA = drawM(g), dB = drawM(vec3(q, -z) * uRot);\n  vec4 dK = 1.0 - uDrawK;'],
    ['vec4 L1 = texelFetch(uL1, px, 0);', 'vec4 L1 = texelFetch(uL1, px, 0);\n  L1 *= dK * dA;'],
    [', blurMix);', ', blurMix);\n    L2 *= vec4(dK.xyz, 1.0) * dB;'],
    ['uPatMix * uReveal;', 'uPatMix * uReveal;\n    wA *= dK.w * dA; wB *= dK.w * dA;'],
    // the rim: drawn clockwise from the top
    ['max(L1.r, ring)', 'max(L1.r, ring * dK.x * dA * step(fract(atan(q.x, q.y) / TAU + 1.0), 1.0 - uDrawM.z))'],
    // a thin bright line where the draw is happening (not for scatter, which has no edge)
    ['over(col, a, uLineCol * lit, L1.g * uWLine * uReveal);', 'over(col, a, uLineCol * lit, L1.g * uWLine * uReveal);\n  over(col, a, uLineCol, uDrawM.x < 4.5 ? dA * (1.0 - dA) * 2.8 : 0.0);']
  ] }
];
// One shader source, changed if it is one of the three. All or nothing: with an anchor missing or found twice (engine
// and module out of step) the source is returned as it was and ok is false.
function patch(src) {
  const sh = SHADERS.find(s => src.indexOf(s.has) >= 0);
  if (!sh) return { src: src, name: '', ok: true };
  if (src.indexOf(sh.mark) >= 0) return { src: src, name: sh.name, ok: true };
  let out = src;
  for (const e of sh.edits) {
    if (src.split(e[0]).length !== 2) return { src: src, name: sh.name, ok: false };
    out = out.replace(e[0], () => e[1]);
  }
  return { src: out, name: sh.name, ok: true };
}

/* ------------------------------------------------------------------ *
 * Running
 * ------------------------------------------------------------------ */
const RAD = Math.PI / 180;
function init(ctx) {
  const gl = ctx.gl;
  let style = 'line', sent = '', off = false, said = false;
  // Whether the engine's programs carry this module's uniforms. They do not when a patch found no anchor, or when the
  // changed shader did not build and the engine fell back to its own. Then the draw is off, and the console says so.
  function check() {
    sent = '';
    off = [['line', 'uDrawL'], ['dot', 'uDrawD'], ['surface', 'uDrawK']].some(x => { ctx.P[x[0]].use(); return !gl.getUniformLocation(gl.getParameter(gl.CURRENT_PROGRAM), x[1]); });
    if (off && !said && !gl.isContextLost()) { said = true; console.error('Globe module "draw" could not patch the engine\'s shaders, so a Draw shows the finished globe.'); }
    send();
  }
  // Sends what the timeline says now, when it differs from what was sent. With nothing said, that is the finished globe.
  function send() {
    if (off) return;
    const s = ctx.value('drawStyle'), a = ctx.value('draw'), g = ctx.design().globe;
    if (STYLES.indexOf(s) >= 0) style = s;                           // anything else (a hand-over's designed value) keeps the style in use
    const p = plan(style, a === undefined ? 1 : a, layers(ctx.config()));
    const la = g.latitude * RAD, lo = g.longitude * RAD, u0 = (g.longitude - 90) / 360 + 0.5, key = JSON.stringify([p, la, lo]);
    if (key === sent) return;
    sent = key;
    ctx.P.line.use().v2('uDrawL', 1 - p.grid, 1 - p.coast);
    ctx.P.dot.use().f('uDrawD', 1 - p.dots);
    const sf = ctx.P.surface.use();
    sf.v4('uDrawK', 1 - p.fade.grid, 1 - p.fade.coast, 1 - p.fade.dots, 1 - p.fade.fill);
    sf.v4('uDrawM', p.mode, 1 - p.p, 1 - p.rim, u0);                 // a sweep starts at the left edge of the designed view
    sf.v3('uDrawC', [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)]);   // a ripple at its centre
  }
  check();                                                           // before the first frame: an intro must not flash the finished globe first
  return { frame() { send(); return false; }, restore: check };
}

G.draw = { STYLES: STYLES, util: { plan: plan, layers: layers, patch: patch } };
G.use({ name: 'draw', init: init, glsl: s => patch(s).src });
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
