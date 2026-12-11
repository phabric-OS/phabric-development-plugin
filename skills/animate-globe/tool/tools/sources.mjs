// Where each part of the designer lives, and how index.html refers to it. Shared by split, build and the tests.
import { readFileSync } from 'node:fs';

export const ROOT = new URL('../', import.meta.url);

// The inline <script id="..."> blocks of the single-file designer, in page order, and their source files.
export const SCRIPTS = {
  'globe-engine': 'src/engine/globe-engine.js',
  'globe-overlays': 'src/engine/globe-overlays.js',
  'globe-timeline': 'src/engine/globe-timeline.js',
  'globe-draw': 'src/engine/globe-draw.js',
  'globe-flare': 'src/engine/globe-flare.js',
  'globe-lib': 'src/designer/globe-lib.js',
  'globe-kit': 'src/export/kit.js',
  'globe-app': 'src/designer/globe-app.js'
};
export const STYLES = 'styles.css';

export const STYLE_LINK = '<link rel="stylesheet" href="' + STYLES + '">';
export const scriptTag = id => '<script id="' + id + '" src="' + SCRIPTS[id] + '"></script>';

export const readText = path => readFileSync(new URL(path, ROOT), 'utf8');

// The source text of one block, as it sits between its tags in the single file (no leading newline; ends in one).
export const sourceText = id => readText(SCRIPTS[id]);

// index.html with every <link>/<script src> for our own files replaced by the file's text: the single-file page.
// read: path -> text.
export function inline(html, read = readText) {
  if (html.indexOf(STYLE_LINK) < 0) throw new Error('index.html has no ' + STYLE_LINK);
  let out = html.replace(STYLE_LINK, () => '<style>\n' + read(STYLES) + '</style>');
  for (const id in SCRIPTS) {
    const tag = scriptTag(id);
    if (out.indexOf(tag) < 0) throw new Error('index.html has no ' + tag);
    out = out.replace(tag, () => '<script id="' + id + '">\n' + read(SCRIPTS[id]) + '</script>');
  }
  return out;
}
