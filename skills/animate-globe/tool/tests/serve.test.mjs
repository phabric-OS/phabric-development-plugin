// The designer server for real: a child process on a free port, a temporary templates store and project.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { G, GlobeLib } from '../tools/node-kit.mjs';

const script = fileURLToPath(new URL('../tools/serve.mjs', import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), 'globe-serve-'));
const data = join(tmp, 'data'), project = join(tmp, 'project');
mkdirSync(join(project, '.animated-globe'), { recursive: true });
writeFileSync(join(project, '.animated-globe', 'context.json'), JSON.stringify({ framework: 'vite', pages: [{ route: '/', file: 'src/App.tsx' }] }));

// Starts a server and resolves { base, proc, lines } once it prints its URL.
function start(extra) {
  const proc = spawn(process.execPath, [script, '--port', String(19000 + Math.floor(Math.random() * 2000)), '--data', data].concat(extra), { stdio: ['ignore', 'pipe', 'pipe'] });
  const lines = [];
  return new Promise((resolve, reject) => {
    proc.stdout.setEncoding('utf8');
    proc.stdout.on('data', s => {
      lines.push(...s.split('\n').filter(Boolean));
      const m = /ANIMATED_GLOBE_URL (\S+)/.exec(s);
      if (m) resolve({ base: m[1].replace(/\/$/, ''), proc, lines });
    });
    proc.stderr.on('data', s => reject(new Error(String(s))));
    proc.on('exit', code => reject(new Error('server exited ' + code)));
  });
}
const exited = proc => new Promise(r => (proc.exitCode !== null ? r(proc.exitCode) : proc.on('exit', r)));

test('the templates store works through the server, the way the designer uses it', async () => {
  const { base, proc } = await start([]);
  try {
    assert.ok(existsSync(join(data, 'templates', 'tkaccelis', 'tkaccelis.config.json')), 'first run copies the shipped templates');
    const root = GlobeLib.serverDir('.animated-globe', '', (u, o) => fetch(base + u, o));
    const s = GlobeLib.templateStore(root);
    const before = (await s.list()).items.length;
    const png = new Uint8Array([137, 80, 78, 71, 1, 2, 3]);
    assert.equal((await s.save(G.sanitize({ land: { style: 'hex' } }), 'Night Lights', png.buffer, { overwrite: false })).status, 'saved');
    assert.equal((await s.save(G.sanitize({}), 'night-lights', null, { overwrite: false })).status, 'exists');
    const { items, errors } = await s.list();
    assert.equal(errors.length, 0);
    assert.equal(items.length, before + 1);
    const t = items.find(i => i.slug === 'night-lights');
    assert.equal(t.config.land.style, 'hex');
    assert.deepEqual([...new Uint8Array(await t.preview.arrayBuffer())], [...png]);
    assert.equal((await s.rename('night-lights', 'Day Lights')).status, 'saved');
    assert.ok(existsSync(join(data, 'templates', 'day-lights', 'day-lights.config.json')));
    assert.equal(existsSync(join(data, 'templates', 'night-lights')), false);
    await s.writeThemes([{ id: 'x', name: 'X', colors: { background: '#000000' } }]);
    assert.equal((await s.readThemes())[0].id, 'x');
    await s.remove('day-lights');
    assert.equal(existsSync(join(data, 'templates', 'day-lights')), false);
    await assert.rejects(root.getDirectoryHandle('nope'), e => e.name === 'NotFoundError');
  } finally { proc.kill(); }
});

test('the server refuses paths outside the store and writes from other sites', async () => {
  const { base, proc } = await start([]);
  try {
    assert.equal((await fetch(base + '/api/fs/..%2F..%2Fsecret?stat')).status, 403);
    const foreign = await fetch(base + '/api/fs/templates/x.txt', { method: 'PUT', body: 'x', headers: { origin: 'http://evil.example' } });
    assert.equal(foreign.status, 403);
    assert.equal((await fetch(base + '/api/project')).status, 404, 'no project: no handoff API');
    assert.equal((await fetch(base + '/api/info').then(r => r.json())).handoff, false);
    assert.ok((await fetch(base + '/index.html')).ok);
    assert.equal((await fetch(base + '/styles.css')).headers.get('content-type'), 'text/css');
  } finally { proc.kill(); }
});

test('a handoff writes the project folder, then the server exits', async () => {
  const { base, proc, lines } = await start(['--project', project]);
  assert.equal((await fetch(base + '/api/project').then(r => r.json())).framework, 'vite');
  assert.equal((await fetch(base + '/api/previous')).status, 204, 'no earlier design: empty, not an error');
  const bad = await fetch(base + '/api/handoff', { method: 'POST', body: JSON.stringify({ answers: {}, files: [{ name: '../x.js', text: '' }] }) });
  assert.equal(bad.status, 400);
  const body = {
    answers: { where: 'new', route: '/welcome' },
    design: { name: 'Test' },
    files: [{ name: 'globe.config.json', text: '{"version":2}\n' }, { name: 'INTEGRATION_PROMPT.md', text: '# hi\n' }],
    preview: 'data:image/png;base64,' + Buffer.from([137, 80, 78, 71]).toString('base64')
  };
  const res = await fetch(base + '/api/handoff', { method: 'POST', body: JSON.stringify(body), headers: { origin: base, 'content-type': 'application/json' } });
  assert.equal(res.status, 200);
  assert.equal(await exited(proc), 0);
  const dir = join(project, '.animated-globe');
  assert.ok(lines.some(l => l === 'HANDOFF_READY ' + dir));
  const record = JSON.parse(readFileSync(join(dir, 'handoff.json'), 'utf8'));
  assert.equal(record.answers.route, '/welcome');
  assert.deepEqual(record.files, ['globe.config.json', 'INTEGRATION_PROMPT.md', 'preview.png']);
  assert.equal(readFileSync(join(dir, 'globe.config.json'), 'utf8'), '{"version":2}\n');
  assert.ok(existsSync(join(dir, 'context.json')), 'the context file stays');
});

test.after(() => rmSync(tmp, { recursive: true, force: true }));

test('with its port busy it prints one URL, for the port it really got', async () => {
  const net = await import('node:net');
  const port = 21000 + Math.floor(Math.random() * 2000);
  const blockers = await Promise.all([port, port + 1].map(p => new Promise((resolve, reject) => {
    const s = net.createServer().once('error', reject).listen(p, '127.0.0.1', () => resolve(s));
  })));
  const proc = spawn(process.execPath, [script, '--port', String(port), '--data', data], { stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    let out = '';
    proc.stdout.setEncoding('utf8');
    proc.stdout.on('data', s => { out += s; });
    for (let i = 0; i < 50 && !out.includes('serving'); i++) await new Promise(r => setTimeout(r, 100));
    await new Promise(r => setTimeout(r, 300));                    // a stacked handler would have fired by now
    const urls = out.match(/ANIMATED_GLOBE_URL \S+/g) || [];
    assert.equal(urls.length, 1, 'one URL line, not one per busy port:\n' + out);
    assert.equal(urls[0], 'ANIMATED_GLOBE_URL http://127.0.0.1:' + (port + 2) + '/');
    assert.equal((await fetch('http://127.0.0.1:' + (port + 2) + '/')).status, 200);
  } finally { proc.kill(); blockers.forEach(s => s.close()); }
});
