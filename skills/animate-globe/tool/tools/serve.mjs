// The designer's local server: static files, a templates store outside the tool folder, and the "Add to Current
// Project" handoff. Binds to 127.0.0.1 only.
//
//   node tools/serve.mjs [--port 8765] [--project <dir>] [--data <dir>] [--open] [--keep]
//
//   --project  The React project the design is for. Turns on /api/project, /api/previous and /api/handoff, and with
//              them the designer's "Add to Current Project" button. The handoff writes <project>/.animated-globe/.
//   --data     Where templates live (default ~/.animated-globe). The tool folder may be a read-only plugin install.
//   --open     Open the designer in the default browser.
//   --keep     Keep serving after a handoff (tests). Without it the server prints HANDOFF_READY <folder> and exits 0,
//              which is how /pdp:animate-globe learns the design is ready.
//
// Prints "ANIMATED_GLOBE_URL <url>" once listening. Port in use: tries the next 20.
import { createServer } from 'node:http';
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
const arg = name => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : undefined; };
const flag = name => args.includes('--' + name);
const legacyPort = /^\d+$/.test(args[0] || '') ? Number(args[0]) : 0;            // old usage: serve.mjs <port>

const root = fileURLToPath(new URL('..', import.meta.url));
const project = arg('project') ? resolve(arg('project')) : null;
const handoffDir = project ? join(project, '.animated-globe') : null;
const data = resolve(arg('data') || join(homedir(), '.animated-globe'));
const firstPort = Number(arg('port')) || legacyPort || 8765;
const MAX_BODY = 20 * 1024 * 1024;
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.md': 'text/markdown' };
let origin = '';

const send = (res, code, body, type) => res.writeHead(code, { 'content-type': type || 'application/json', 'cache-control': 'no-store' }).end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
const oops = (res, code, name, message) => send(res, code, { name, message });

// A path below base from URL segments, or null when it would leave base.
function inside(base, rel) {
  const parts = rel.split('/').filter(Boolean).map(decodeURIComponent);
  if (parts.some(p => p === '..' || p === '.' || /[\\:]/.test(p))) return null;
  const full = resolve(base, ...parts);
  return full === base || full.startsWith(base + sep) ? full : null;
}
function readBody(req) {
  return new Promise((ok, fail) => {
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { fail(Object.assign(new Error('Too large'), { code: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => ok(Buffer.concat(chunks)));
    req.on('error', fail);
  });
}
// Writes come only from the designer page itself: a page on another site cannot post to this server.
const sameOrigin = req => !req.headers.origin || req.headers.origin === origin;
const kindOf = async p => { try { return (await stat(p)).isDirectory() ? 'directory' : 'file'; } catch (e) { return null; } };

/* ---- /api/fs: the templates store, shaped for GlobeLib.serverDir ---- */
async function fsApi(req, res, rel, q) {
  const p = inside(data, rel);
  if (!p) return oops(res, 403, 'SecurityError', 'That path leaves the templates folder.');
  const kind = await kindOf(p);
  if (req.method === 'GET' && q.has('stat')) return kind ? send(res, 200, { kind }) : oops(res, 404, 'NotFoundError', rel + ' was not found.');
  if (req.method === 'GET' && q.has('list')) {
    if (kind !== 'directory') return oops(res, kind ? 409 : 404, kind ? 'TypeMismatchError' : 'NotFoundError', rel + ' is not a folder.');
    const list = (await readdir(p, { withFileTypes: true })).map(d => ({ name: d.name, kind: d.isDirectory() ? 'directory' : 'file' }));
    return send(res, 200, list);
  }
  if (req.method === 'GET') {
    if (kind !== 'file') return oops(res, kind ? 409 : 404, kind ? 'TypeMismatchError' : 'NotFoundError', rel + ' is not a file.');
    return send(res, 200, await readFile(p), types[extname(p)] || 'application/octet-stream');
  }
  if (!sameOrigin(req)) return oops(res, 403, 'SecurityError', 'Writes must come from the designer page.');
  if (req.method === 'PUT' && q.has('dir')) {
    if (kind === 'file') return oops(res, 409, 'TypeMismatchError', rel + ' is a file.');
    await mkdir(p, { recursive: true });
    return send(res, 200, { ok: true });
  }
  if (req.method === 'PUT') {
    if (kind === 'directory') return oops(res, 409, 'TypeMismatchError', rel + ' is a folder.');
    const body = await readBody(req);
    await mkdir(dirname(p), { recursive: true });
    await writeFile(p, body);
    return send(res, 200, { ok: true });
  }
  if (req.method === 'DELETE') {
    if (!kind) return oops(res, 404, 'NotFoundError', rel + ' was not found.');
    if (p === data) return oops(res, 403, 'SecurityError', 'The templates root cannot be removed.');
    if (kind === 'directory' && !q.has('recursive') && (await readdir(p)).length) return oops(res, 409, 'InvalidModificationError', rel + ' is not empty.');
    await rm(p, { recursive: true, force: true });
    return send(res, 200, { ok: true });
  }
  return oops(res, 405, 'NotSupportedError', req.method + ' is not supported here.');
}

/* ---- the handoff to the project ---- */
const FILE_NAME = /^[A-Za-z0-9][\w.-]{0,80}$/;
async function handoff(req, res) {
  if (!handoffDir) return oops(res, 404, 'NotFoundError', 'This designer was not opened for a project.');
  if (!sameOrigin(req)) return oops(res, 403, 'SecurityError', 'The handoff must come from the designer page.');
  let body;
  try { body = JSON.parse((await readBody(req)).toString('utf8')); }
  catch (e) { return oops(res, e.code === 413 ? 413 : 400, 'DataError', e.code === 413 ? 'The handoff is larger than 20 MB.' : 'The handoff is not valid JSON.'); }
  const files = Array.isArray(body && body.files) ? body.files : [];
  if (!body || typeof body.answers !== 'object' || !files.length) return oops(res, 400, 'DataError', 'The handoff needs answers and files.');
  for (const f of files) if (!f || !FILE_NAME.test(f.name || '') || typeof f.text !== 'string' || f.name === 'handoff.json' || f.name === 'context.json') return oops(res, 400, 'DataError', 'Bad file in the handoff: ' + (f && f.name));
  await mkdir(handoffDir, { recursive: true });
  for (const f of files) await writeFile(join(handoffDir, f.name), f.text);
  const written = files.map(f => f.name);
  const png = typeof body.preview === 'string' && /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(body.preview);
  if (png) { await writeFile(join(handoffDir, 'preview.png'), Buffer.from(png[1], 'base64')); written.push('preview.png'); }
  const record = { version: 1, at: new Date().toISOString(), project, design: body.design || {}, answers: body.answers, files: written };
  await writeFile(join(handoffDir, 'handoff.json'), JSON.stringify(record, null, 2) + '\n');
  send(res, 200, { ok: true, folder: handoffDir, files: written.concat('handoff.json') });
  console.log('HANDOFF_READY ' + handoffDir);
  if (!flag('keep')) setTimeout(() => { server.close(); process.exit(0); }, 250);
}

async function api(req, res, path, q) {
  if (path === '/api/info') return send(res, 200, { project, data, handoff: !!project });
  if (path.startsWith('/api/fs/') || path === '/api/fs') return fsApi(req, res, path.slice('/api/fs'.length), q);
  if (path === '/api/project' || path === '/api/previous') {
    if (!handoffDir) return oops(res, 404, 'NotFoundError', 'This designer was not opened for a project.');
    const file = join(handoffDir, path === '/api/project' ? 'context.json' : 'globe.config.json');
    if (!existsSync(file)) { res.writeHead(204, { 'cache-control': 'no-store' }).end(); return; }   // nothing yet: a normal answer, not an error
    return send(res, 200, await readFile(file));
  }
  if (path === '/api/handoff' && req.method === 'POST') return handoff(req, res);
  return oops(res, 404, 'NotFoundError', 'No such API.');
}

const server = createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    if (u.pathname.startsWith('/api/')) return await api(req, res, u.pathname, u.searchParams);
    if (req.method !== 'GET' && req.method !== 'HEAD') return oops(res, 405, 'NotSupportedError', 'Read only.');
    const path = normalize(decodeURIComponent(u.pathname)).replace(/^([/\\])+/, '');
    const file = join(root, path || 'index.html');
    if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
    } catch { res.writeHead(404).end('not found'); }
  } catch (e) {
    if (!res.headersSent) oops(res, 500, 'UnknownError', String(e && e.message || e));
  }
});

// First run: start the templates store with the templates that ship with the tool.
if (!existsSync(join(data, 'templates')) && existsSync(join(root, 'templates'))) {
  await mkdir(data, { recursive: true });
  await cp(join(root, 'templates'), join(data, 'templates'), { recursive: true });
}

// One 'listening' handler, set once, that reads the port that really bound. Passing a callback to each
// server.listen() retry would stack one per busy port, and they would all fire on the port that finally
// binds: one URL line and one browser tab per busy port, the first of them pointing at someone else's server.
function listen(port, tries) {
  server.once('error', e => {
    if (e.code === 'EADDRINUSE' && tries > 0) return listen(port + 1, tries - 1);
    console.error('Could not start the server: ' + e.message);
    process.exit(1);
  });
  server.listen(port, '127.0.0.1');
}
server.once('listening', () => {
  origin = 'http://127.0.0.1:' + server.address().port;
  console.log('ANIMATED_GLOBE_URL ' + origin + '/');
  console.log('serving ' + root + (project ? ' for ' + project : '') + '; templates in ' + data);
  if (flag('open')) {
    const cmd = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', origin + '/']] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [origin + '/']];
    spawn(cmd[0], cmd[1], { detached: true, stdio: 'ignore' }).unref();
  }
});
listen(firstPort, 20);
