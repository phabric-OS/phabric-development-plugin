// Dev-only: evaluates the designer's source files (src/**, named by their <script id> in index.html) in a Node vm
// context, so their pure logic can be tested.
import vm from 'node:vm';
import { SCRIPTS, sourceText } from '../tools/sources.mjs';

// The text of one block, as the single-file page carries it between its tags.
export function blockText(id) {
  if (!SCRIPTS[id]) throw new Error('No script "' + id + '" in tools/sources.mjs');
  return '\n' + sourceText(id);
}

function context() {
  const ctx = vm.createContext({ console, TextEncoder, TextDecoder, atob, btoa, Blob, structuredClone });
  ctx.window = ctx;
  return ctx;
}

// Evaluates source text in a fresh context and returns the global it defines.
export function loadSource(src, globalName, ctx = context()) {
  vm.runInContext(src, ctx, { filename: globalName + '.js' });
  return ctx[globalName];
}

export function loadBlock(id, globalName, preload = []) {
  const ctx = context();
  for (const p of preload) vm.runInContext(blockText(p), ctx, { filename: p + '.js' });
  return loadSource(blockText(id), globalName, ctx);
}
