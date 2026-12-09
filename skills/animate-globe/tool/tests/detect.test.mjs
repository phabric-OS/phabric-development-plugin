import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../tools/detect-project.mjs', import.meta.url));
function project(files) {
  const dir = mkdtempSync(join(tmpdir(), 'globe-detect-'));
  for (const f in files) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), typeof files[f] === 'string' ? files[f] : JSON.stringify(files[f])); }
  return dir;
}
const detect = dir => JSON.parse(execFileSync(process.execPath, [script, dir], { encoding: 'utf8' }));

test('a Vite app with react-router: routes, their page files and sections', () => {
  const dir = project({
    'package.json': { name: 'shop', dependencies: { react: '^19.0.0', 'react-router-dom': '^7.0.0' }, devDependencies: { vite: '^8.0.0', typescript: '^7.0.0', tailwindcss: '^4.0.0' } },
    'tsconfig.json': { compilerOptions: { strict: true } },
    'index.html': '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'">',
    'src/main.tsx': 'createRoot(el).render(<BrowserRouter><Routes><Route path="/" element={<Home />} /><Route path="about" element={<About />} /></Routes></BrowserRouter>)',
    'src/pages/Home.tsx': 'export default function Home() { return (<main><Hero /><Features /><section id="pricing"></section><Footer /></main>); }',
    'src/pages/About.tsx': 'export function About() { return (<div><Team /></div>); }',
    'src/components/.keep': ''
  });
  try {
    const c = detect(dir);
    assert.equal(c.framework, 'vite');
    assert.equal(c.router, 'react-router');
    assert.deepEqual(c.pages.map(p => [p.route, p.file]), [['/', 'src/pages/Home.tsx'], ['/about', 'src/pages/About.tsx']]);
    assert.deepEqual(c.pages[0].sections, ['Hero', 'Features', 'Footer', 'section "pricing"']);
    assert.deepEqual(c.styling, ['tailwind']);
    assert.equal(c.constraints.selfHostRequired, true);
    assert.match(c.constraints.reason, /Content Security Policy/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a Next.js app router project: routes from folders, route groups dropped', () => {
  const dir = project({
    'package.json': { name: 'site', dependencies: { next: '16.0.0', react: '19.0.0' } },
    'app/page.tsx': 'export default function Page() { return (<Landing />); }',
    'app/(marketing)/pricing/page.tsx': 'export default function Page() { return (<Plans />); }',
    'app/layout.tsx': ''
  });
  try {
    const c = detect(dir);
    assert.equal(c.framework, 'next-app');
    assert.deepEqual(c.pages.map(p => p.route), ['/', '/pricing']);
    assert.equal(c.constraints.selfHostRequired, false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a Power Apps code app must host the coastline itself', () => {
  const dir = project({ 'package.json': { name: 'codeapp', dependencies: { react: '19.0.0' }, devDependencies: { vite: '8.0.0' } }, 'power.config.json': {}, 'src/App.tsx': 'export default function App() { return (<Shell />); }' });
  try {
    const c = detect(dir);
    assert.equal(c.constraints.selfHostRequired, true);
    assert.match(c.constraints.reason, /Power Apps/);
    assert.deepEqual(c.pages, [{ route: '/', file: 'src/App.tsx', name: 'App', sections: ['Shell'] }]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
