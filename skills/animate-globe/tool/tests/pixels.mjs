// Dev-only: helpers for the phase 2 browser checks, imported into the designer page from the dev server.
// Browser only: no Node APIs.
export const BASE = { globe: { offsetX: 0, offsetY: 0, scale: 0.8, fit: 'contain', grid: false, preview: false } };

const deep = (a, b) => {
  const o = Object.assign({}, a);
  for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a && typeof a[k] === 'object' ? deep(a[k], b[k]) : b[k];
  return o;
};

// A globe of `size` CSS px in the page's top-left corner, at DPR 1. Resolves once its land is drawn.
export function mountGlobe(cfg, size = 400) {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;width:' + size + 'px;height:' + size + 'px';
  document.body.append(el);
  return new Promise((resolve, reject) => {
    let globe = null, done = false;
    const onStatus = s => {
      if (done) return;
      if (s.state === 'ready') { done = true; setTimeout(() => resolve({ globe: globe, el: el }), 50); }
      else if (s.state === 'error') { done = true; reject(new Error(s.message)); }
    };
    globe = window.AnimatedGlobe.create(el, deep(BASE, cfg || {}), { maxDpr: 1, onStatus: onStatus });
  });
}

const frame = globe => new Promise((res, rej) => {
  const t = setTimeout(() => rej(new Error('no snapshot')), 6000);
  globe.snapshot(b => { clearTimeout(t); res(b); });
});

// Pixels in device px from the canvas's top-left.
export async function region(globe, x, y, w, h) {
  const bmp = await createImageBitmap(await frame(globe));
  const c = document.createElement('canvas');
  c.width = bmp.width; c.height = bmp.height;
  const g = c.getContext('2d');
  g.drawImage(bmp, 0, 0);
  return g.getImageData(x, y, w, h).data;
}
export async function pixelAt(globe, x, y) { return Array.from(await region(globe, x, y, 1, 1)); }
export const wait = ms => new Promise(r => setTimeout(r, ms));
