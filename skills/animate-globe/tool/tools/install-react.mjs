// Writes the React component folder for a design into a project. Used by /pdp:animate-globe after the handoff.
//
//   node tools/install-react.mjs --config <globe.config.json> --out <project>/src/components/animated-globe [--force]
//
// Writes: animated-globe.js (the engine with only the modules this design uses, marked so lint and type checks skip
// it), animated-globe.d.ts, AnimatedGlobe.tsx,
// globe.config.json (sanitized) and index.ts. An existing AnimatedGlobe.tsx is kept unless --force, so a project's own
// changes to it survive a design update. Prints a JSON summary.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './sources.mjs';
import { engineSource, sanitize, landTier } from './node-kit.mjs';

const args = process.argv.slice(2);
const arg = name => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : undefined; };
const configPath = arg('config'), out = arg('out'), force = args.includes('--force');
if (!configPath || !out) {
  console.error('Usage: node tools/install-react.mjs --config <globe.config.json> --out <folder> [--force]');
  process.exit(2);
}

let input;
try { input = JSON.parse(readFileSync(configPath, 'utf8')); }
catch (e) { console.error('Could not read the design at ' + configPath + ': ' + e.message); process.exit(1); }
const { config, notes } = sanitize(input);

const dir = resolve(out);
mkdirSync(dir, { recursive: true });
const tool = p => readFileSync(fileURLToPath(new URL(p, ROOT)), 'utf8');
const written = [], kept = [];
const put = (name, text, keep) => {
  const file = join(dir, name);
  if (keep && existsSync(file) && !force) { kept.push(name); return; }
  writeFileSync(file, text);
  written.push(name);
};

put('animated-globe.js', '/* eslint-disable */\n// @ts-nocheck\n' + engineSource(config));
put('animated-globe.d.ts', tool('src/engine/animated-globe.d.ts'));
put('globe.config.json', JSON.stringify(config, null, 2) + '\n');
put('AnimatedGlobe.tsx', tool('src/react/AnimatedGlobe.tsx'), true);
put('index.ts', "export { AnimatedGlobe, globeDesign, type AnimatedGlobeProps } from './AnimatedGlobe';\nexport type * from './animated-globe';\n", true);

console.log(JSON.stringify({ folder: dir, written, kept, landTier: landTier(config), modules: { overlays: config.overlays.length > 0, timeline: config.timeline.enabled && config.timeline.keyframes.length > 0, draw: config.timeline.enabled && config.timeline.keyframes.some(k => k.type === 'draw'), flare: config.flare.enabled }, notes }, null, 2));
