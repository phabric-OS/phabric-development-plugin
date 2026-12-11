// The engine, GlobeLib and GlobeKit loaded in Node (a vm context, no DOM), so the server, the installer and the tests
// build exactly the files the designer exports.
import vm from 'node:vm';
import { sourceText } from './sources.mjs';

const ctx = vm.createContext({ console, TextEncoder, TextDecoder, atob, btoa, Blob, structuredClone });
ctx.window = ctx;
for (const id of ['globe-engine', 'globe-overlays', 'globe-timeline', 'globe-draw', 'globe-flare', 'globe-lib', 'globe-kit']) vm.runInContext(sourceText(id), ctx, { filename: id + '.js' });

export const G = ctx.AnimatedGlobe;
export const GlobeLib = ctx.GlobeLib;
export const GlobeKit = ctx.GlobeKit;

// A block's text as an export carries it: trimmed, ending in one newline, code comments stripped (spec 8.6).
const exportText = id => GlobeLib.stripComments(sourceText(id).replace(/^\s+|\s+$/g, '') + '\n');
export const engineSource = c => GlobeKit.engineSource(c, exportText);
export const kit = GlobeKit.make({ G, lib: GlobeLib, engineSource });

// A full, clamped design from any input, as a plain object of this realm, plus what sanitize changed.
export function sanitize(input) {
  const notes = [];
  const c = JSON.parse(JSON.stringify(G.sanitize(input, notes)));
  return { config: c, notes: [...notes] };
}
// The coastline tier the engine picks for a design (spec: 110m below detail 0.3).
export const landTier = c => (c.land.detail < 0.3 ? '110m' : '50m');
