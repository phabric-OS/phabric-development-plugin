// Reads a React project and writes what the designer's handoff dialog needs to <project>/.animated-globe/context.json.
// A first pass the skill then checks and refines (page sections especially): it reads files, it never changes code.
//
//   node tools/detect-project.mjs <project> [--write]      prints the context JSON; --write also saves it
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve, sep } from 'node:path';

const dir = resolve(process.argv[2] || '.');
const read = p => { try { return readFileSync(join(dir, p), 'utf8'); } catch (e) { return null; } };
const json = p => { const t = read(p); if (t === null) return null; try { return JSON.parse(t.replace(/^﻿/, '')); } catch (e) { return null; } };
const has = p => existsSync(join(dir, p));
const posix = p => p.split(sep).join('/');
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', '.next', 'out', 'coverage', '.animated-globe', '.vite']);

function walk(base, test, out = [], depth = 0) {
  const full = join(dir, base);
  if (!existsSync(full) || depth > 8) return out;
  for (const name of readdirSync(full)) {
    if (SKIP.has(name) || name.startsWith('.')) continue;
    const rel = base ? base + '/' + name : name, st = statSync(join(full, name));
    if (st.isDirectory()) walk(rel, test, out, depth + 1);
    else if (test(rel)) out.push(rel);
  }
  return out;
}

const pkg = json('package.json');
if (!pkg) { console.error('No package.json in ' + dir + ': not a JavaScript project.'); process.exit(1); }
const deps = Object.assign({}, pkg.dependencies, pkg.devDependencies);
const ver = name => deps[name] || null;

const framework = ver('next') ? (has('app') || has('src/app') ? 'next-app' : 'next-pages') : ver('vite') ? 'vite' : ver('react-scripts') ? 'cra' : 'other';
const router = framework.startsWith('next') ? 'next' : ver('react-router-dom') || ver('react-router') ? 'react-router' : ver('@tanstack/react-router') ? 'tanstack' : 'none';
const tsconfig = json('tsconfig.app.json') || json('tsconfig.json') || {};
const co = tsconfig.compilerOptions || {};

// Top-level sections of a page: the components its JSX renders, and <section>/<header> ids and aria-labels.
function sectionsOf(file) {
  const src = read(file) || '';
  const ret = src.lastIndexOf('return (');
  const jsx = ret >= 0 ? src.slice(ret) : src;
  const names = [];
  for (const m of jsx.matchAll(/<([A-Z][A-Za-z0-9]*)[\s/>]/g)) if (!names.includes(m[1]) && !/^(Fragment|Suspense|Route|Routes|Outlet|Link|NavLink|Navigate)$/.test(m[1])) names.push(m[1]);
  for (const m of jsx.matchAll(/<(section|header|footer)[^>]*(?:id|aria-label)="([^"]+)"/g)) names.push(m[1] + ' "' + m[2] + '"');
  return names.slice(0, 24);
}
const nameOf = f => basename(f).replace(/\.(t|j)sx?$/, '').replace(/^(page|index)$/i, () => basename(f.split('/').slice(0, -1).join('/')) || 'Home');

const pages = [];
if (framework === 'next-app') {
  const base = has('src/app') ? 'src/app' : 'app';
  for (const f of walk(base, p => /(^|\/)page\.(t|j)sx?$/.test(p))) {
    const route = '/' + f.slice(base.length + 1).split('/').slice(0, -1).filter(s => !/^\(.*\)$/.test(s)).join('/');
    pages.push({ route: route === '/' ? '/' : route.replace(/\/$/, ''), file: f, name: nameOf(f), sections: sectionsOf(f) });
  }
} else if (framework === 'next-pages') {
  const base = has('src/pages') ? 'src/pages' : 'pages';
  for (const f of walk(base, p => /\.(t|j)sx?$/.test(p) && !/(^|\/)(_app|_document|_error|api\/)/.test(p.slice(base.length + 1)))) {
    const route = '/' + f.slice(base.length + 1).replace(/\.(t|j)sx?$/, '').replace(/(^|\/)index$/, '');
    pages.push({ route: route === '/' ? '/' : route, file: f, name: nameOf(f), sections: sectionsOf(f) });
  }
} else {
  // react-router: <Route path="x" element={<Y />}> and { path: 'x', element: <Y /> }; the page file is where Y is defined.
  const src = walk('src', p => /\.(t|j)sx?$/.test(p));
  const defined = {};
  for (const f of src) for (const m of (read(f) || '').matchAll(/export\s+(?:default\s+)?(?:function|const)\s+([A-Z]\w*)/g)) defined[m[1]] = defined[m[1]] || f;
  for (const f of src) {
    const text = read(f) || '';
    const found = [...text.matchAll(/<Route[^>]*\bpath=["']([^"']+)["'][^>]*element=\{\s*<([A-Z]\w*)/g), ...text.matchAll(/path:\s*["']([^"']+)["'][^}]*?element:\s*<([A-Z]\w*)/g)];
    for (const m of found) {
      const file = defined[m[2]] || f, route = m[1].startsWith('/') ? m[1] : '/' + m[1];
      if (!pages.some(p => p.route === route)) pages.push({ route, file, name: m[2], sections: sectionsOf(file) });
    }
  }
  if (!pages.length) {
    const app = ['src/App.tsx', 'src/App.jsx', 'src/app.tsx'].find(has);
    if (app) pages.push({ route: '/', file: app, name: 'App', sections: sectionsOf(app) });
  }
}
pages.sort((a, b) => a.route.localeCompare(b.route));

const styling = [];
if (ver('tailwindcss') || has('tailwind.config.js') || has('tailwind.config.ts')) styling.push('tailwind');
if (walk('src', p => /\.module\.(css|scss)$/.test(p)).length) styling.push('css-modules');
if (Object.keys(deps).some(d => /untitledui|@untitled-ui/.test(d)) || has('src/components/base')) styling.push('untitled-ui');
if (ver('styled-components') || ver('@emotion/react')) styling.push('css-in-js');

const powerApps = has('power.config.json') || !!ver('@microsoft/power-apps');
const html = read('index.html') || '';
const csp = /http-equiv=["']Content-Security-Policy["']/i.test(html) || /Content-Security-Policy/.test(read('next.config.js') || read('next.config.mjs') || read('next.config.ts') || '');
const componentsDir = ['src/components', 'components', 'app/components', 'src/ui'].find(has) || 'src/components';
const previous = json('.animated-globe/handoff.json');

const context = {
  projectName: pkg.name || basename(dir),
  framework, router,
  react: ver('react'), typescript: !!ver('typescript') || has('tsconfig.json'),
  strict: co.strict !== false,
  packageManager: has('pnpm-lock.yaml') ? 'pnpm' : has('yarn.lock') ? 'yarn' : has('bun.lockb') || has('bun.lock') ? 'bun' : 'npm',
  styling, componentsDir,
  lint: { eslint: ['eslint.config.js', 'eslint.config.mjs', 'eslint.config.ts', '.eslintrc.json', '.eslintrc.cjs', '.eslintrc.js'].find(has) || null, prettier: ['.prettierrc', '.prettierrc.json', 'prettier.config.js', '.prettierrc.cjs'].find(has) || null },
  pages,
  constraints: {
    selfHostRequired: powerApps || csp,
    reason: powerApps ? 'Power Apps code app: outside fetches are blocked' : csp ? 'the project has a Content Security Policy' : ''
  },
  publicDir: framework.startsWith('next') || framework === 'vite' || framework === 'cra' ? 'public' : null,
  previous: previous && previous.answers ? previous.answers : null
};

const out = JSON.stringify(context, null, 2) + '\n';
if (process.argv.includes('--write')) {
  mkdirSync(join(dir, '.animated-globe'), { recursive: true });
  writeFileSync(join(dir, '.animated-globe', 'context.json'), out);
}
process.stdout.write(out);
