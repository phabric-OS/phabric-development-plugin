#!/usr/bin/env node
/**
 * compliance-scan.mjs — candidate-violation scanner for SCX Code Apps.
 *
 * Self-contained: only node: builtins. No npm install, any Node >= 18, any working directory.
 *
 *   node .claude/skills/compliance-review/compliance-scan.mjs [--project <dir>] [--json]
 *        [--only ID,ID] [--skip ID,ID] [--max-per-rule N] [--strict] [--list-rules]
 *
 * Every hit is a CANDIDATE tied to a rule in CLAUDE.md, pdp:snowflake or pdp:pathway — a lead for
 * /compliance-review to confirm by reading the code, never a verdict on its own. Rules gate on the
 * project's surfaces (snowflake / pathway / claude-design), detected from project.config.json and
 * power.config.json, so a Dataverse-only project is not judged against the pdp:snowflake rules.
 *
 * Exit codes: 0 report produced (any findings), 1 --strict and at least one blocker, 2 usage/IO error.
 */
import fs from 'node:fs';
import path from 'node:path';

const HELP = `compliance-scan.mjs — find candidate rule violations in a Code App

  --project <dir>     project root (default: cwd)
  --json              machine-readable output (what Claude should parse)
  --only <ids>        run only these rule ids (comma-separated)
  --skip <ids>        skip these rule ids
  --max-per-rule <n>  cap findings listed per rule (default 50; the total is still counted)
  --strict            exit 1 when any blocker is found
  --list-rules        print the rule catalogue and exit
  --help`;

const argv = process.argv.slice(2);
const opt = { json: false, strict: false, max: 50, list: false };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  const next = () => {
    if (i + 1 >= argv.length) die(`${a} needs a value`);
    return argv[++i];
  };
  if (a === '--help' || a === '-h') { console.log(HELP); process.exit(0); }
  else if (a === '--project') opt.project = next();
  else if (a === '--json') opt.json = true;
  else if (a === '--only') opt.only = new Set(next().split(',').map((s) => s.trim()));
  else if (a === '--skip') opt.skip = new Set(next().split(',').map((s) => s.trim()));
  else if (a === '--max-per-rule') opt.max = Number(next());
  else if (a === '--strict') opt.strict = true;
  else if (a === '--list-rules') opt.list = true;
  else die(`unknown argument: ${a}\n\n${HELP}`);
}

function die(msg) {
  if (opt?.json) console.log(JSON.stringify({ ok: false, error: msg }, null, 2));
  else console.error(`compliance-scan: ${msg}`);
  process.exit(2);
}

// ---------------------------------------------------------------- rule catalogue
// surface: always | snowflake | pathway | claude-design | design (claude-design or tkui)
const RULES = [
  ['SF1', 'blocker', 'always', 'pdp:snowflake rule 1', 'Hard-coded TKDEV_/TKPRO_ prefix in app code — resolve it at runtime from tmx_EVSnowflakeEnvPrefix'],
  ['SF1B', 'blocker', 'snowflake', 'pdp:snowflake rule 1', 'PROD can fall back to TKDEV — envPrefix.ts must throw outside DEV/TEST, and AuthBootstrap must get prepare={getEnvPrefix}'],
  ['SF2', 'blocker', 'snowflake', 'pdp:snowflake rules 2 + 7', 'Connector called outside src/services/snowflake.ts (ExecuteSqlStatement/GetResults or a generated Snowflake*Service) — every read goes through queryAll()'],
  ['SF2B', 'blocker', 'snowflake', 'pdp:snowflake rule 2', 'A bounded/partition-0 read helper next to queryAll() — queryAll is the only read path; bound the read in SQL'],
  ['SF3', 'major', 'snowflake', 'pdp:snowflake rule 3', 'SQL text outside src/services/sql.ts'],
  ['SF4', 'major', 'snowflake', 'pdp:snowflake rule 4', 'Inline epoch conversion — go through toDate()'],
  ['SF6A', 'blocker', 'always', 'pdp:snowflake rule 6', 'Raw CREATE SCHEMA — schemas only via CREATE_SCHEMA_ROLES'],
  ['SF6B', 'major', 'always', 'pdp:snowflake rule 6', 'CREATE TABLE column without a COMMENT'],
  ['SF6C', 'blocker', 'always', 'pdp:snowflake rule 6', 'Primary key is not a GUID (VARCHAR(36) NOT NULL DEFAULT UUID_STRING()), or IDENTITY/AUTOINCREMENT/SEQUENCE used'],
  ['SF7', 'blocker', 'snowflake', 'pdp:snowflake rule 7', 'Statement routed over the wrong connection (DELETE/TRUNCATE without { role: \'delete\' }, DML through queryAll, SELECT through execute, MERGE…DELETE not split)'],
  ['SF7S', 'blocker', 'snowflake', 'pdp:snowflake rule 7', 'Collapsed Snowflake codegen — src/generated/services/SnowflakeService.ts exists (run node scripts/split-snowflake-datasources.mjs)'],
  ['SF8', 'blocker', 'always', 'pdp:snowflake rule 8', 'CREATE TASK without the matching EXECUTE AS USER "SA_DEV_POWERAPPS"/"SA_PRO_POWERAPPS"'],
  ['SF9A', 'major', 'always', 'pdp:snowflake rule 9', 'Date/time column that is not TIMESTAMP_TZ (TIMESTAMP_NTZ, TIMESTAMP_LTZ or bare TIMESTAMP)'],
  ['SF9B', 'major', 'snowflake', 'pdp:snowflake rule 9', 'toISOString()/getUTC*() in app code — writes go through ts(), display through formatDateTime()'],
  ['SF9C', 'major', 'snowflake', 'pdp:snowflake rule 9', 'TO_CHAR or CURRENT_TIMESTAMP in sql.ts — format in the viewer\'s zone, write the client\'s offset via ts()'],
  ['SF10A', 'major', 'snowflake', 'pdp:snowflake rule 10', 'SELECT * in sql.ts — name the columns the screen uses (shared warehouse)'],
  ['SF10B', 'major', 'snowflake', 'pdp:snowflake rule 10', 'Snowflake call inside a loop — one statement per set, not per row (shared warehouse)'],
  ['SF10C', 'major', 'snowflake', 'pdp:snowflake rule 10', 'Polling (refetchInterval / setInterval) that may re-run a Snowflake query (shared warehouse)'],
  ['SF11A', 'blocker', 'snowflake', 'pdp:snowflake rule 11', 'The Snowflake helper calls ExecuteSqlStatement without setting parameters.query_tag — statements are untagged'],
  ['SF11B', 'blocker', 'always', 'pdp:snowflake rule 11', 'CREATE TASK without a QUERY_TAG naming its app'],
  ['SF11C', 'major', 'snowflake', 'pdp:snowflake rule 11', 'QUERY_TAG set or changed outside the Snowflake helper (ALTER SESSION in app SQL, a hand-typed tag)'],
  ['SF12', 'blocker', 'always', 'pdp:snowflake rule 12', 'Clustering key (CLUSTER BY / RESUME RECLUSTER) — not permitted; drop it with ALTER TABLE … DROP CLUSTERING KEY'],
  ['C1', 'blocker', 'always', 'CLAUDE.md §Build & style', 'Direct @mantine/* import — Mantine is a tkUI peer only'],
  ['C2', 'major', 'always', 'CLAUDE.md §Dependencies / approved-packages.json', 'Import of an explicitly-not-approved library'],
  ['C3', 'major', 'always', 'CLAUDE.md §Data access', 'Generated service imported outside src/services/ (and the permission gate)'],
  ['C4', 'major', 'always', 'CLAUDE.md §Data access', 'Raw fetch/axios in app code — code apps run under CSP connect-src \'none\''],
  ['C5', 'blocker', 'always', 'CLAUDE.md §Permissions', 'AuthBootstrap is not rendered anywhere in src/'],
  ['C6', 'major', 'always', 'CLAUDE.md §Permissions', 'Routes defined in a file that never references PermissionGate/usePermissions'],
  ['C7', 'major', 'always', 'CLAUDE.md §Build & style / deploy-dev check 7', 'Forced mock provider or DEV switch override'],
  ['C8', 'minor', 'always', 'CLAUDE.md §Dependencies / setup step 5', 'package.json is missing the check-packages (or, for Snowflake, split-snowflake) script'],
  ['U1', 'blocker', 'always', 'CLAUDE.md §App updates', '<AppUpdateNotice /> not mounted exactly once (or vendored UpdateNotice never installed)'],
  ['U2', 'blocker', 'always', 'CLAUDE.md §App updates', 'fetch() in the version-polling code'],
  ['U3', 'blocker', 'always', 'CLAUDE.md §App updates / pdp:snowflake rule 1', 'A role in roles.json lacks the CanvasApp read row (or, for Snowflake, the EnvironmentVariableDefinition Global read row)'],
  ['U4', 'minor', 'always', 'CLAUDE.md §App updates', 'Editable form / modal surface without useUpdatePause / useUpdateHold'],
  ['P1', 'blocker', 'always', 'pdp:pathway rule 3', 'Pathway API key in the working tree — revoke it in Pathway'],
  ['P2', 'major', 'pathway', 'pdp:pathway §7', 'Support button not mounted exactly once'],
  ['P3', 'major', 'pathway', 'pdp:pathway §5 / CLAUDE.md §Support tickets', 'Generated Pathway service or a Pathway URL used outside src/services/pathway.ts'],
  ['P4', 'minor', 'pathway', 'pdp:pathway §7', 'Support dialog without useUpdateHold/useUpdatePause'],
  ['P5', 'major', 'pathway', 'pdp:pathway rule 2 / §9', 'Per-app Pathway connection reference — bind the shared tmx_SCXPathwayTicketsGeneral'],
  ['P6', 'major', 'pathway', 'pdp:pathway §3', 'Pathway data source without sharedConnectionId — the push binds the connector, not tmx_SCXPathwayTicketsGeneral'],
  ['D1', 'major', 'claude-design', 'CLAUDE.md §Design', 'Design-system colors_and_type.css not imported by the app entry'],
  ['D2', 'minor', 'claude-design', 'CLAUDE.md §Design', 'No lint:ds script for the design-system adherence rules'],
  ['D3', 'minor', 'claude-design', 'CLAUDE.md §Design', 'Vendored src/ui components without src/ui/VERSIONS.json'],
  ['D4', 'minor', 'design', 'CLAUDE.md §Design', 'Raw hex colour outside the design system — use its tokens'],
].map(([id, severity, surface, ref, title]) => ({ id, severity, surface, ref, title }));

if (opt.list) {
  if (opt.json) console.log(JSON.stringify(RULES, null, 2));
  else for (const r of RULES) console.log(`${r.id.padEnd(5)} ${r.severity.padEnd(7)} ${r.surface.padEnd(13)} ${r.ref} — ${r.title}`);
  process.exit(0);
}

// ---------------------------------------------------------------- project facts
const ROOT = path.resolve(opt.project ?? process.cwd());
if (!fs.existsSync(path.join(ROOT, 'package.json'))) die(`no package.json in ${ROOT} — run from the project root or pass --project`);
const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');
const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const exists = (p) => fs.existsSync(path.join(ROOT, p));

const config = readJson(path.join(ROOT, 'project.config.json')) ?? {};
const powerText = (read(path.join(ROOT, 'power.config.json')) ?? '').toLowerCase();
const pkg = readJson(path.join(ROOT, 'package.json')) ?? {};
const surfaces = new Set();
if (powerText.includes('snowflake') || exists('src/services/snowflake.ts')) surfaces.add('snowflake');
const pathwayRef = config.pathway?.connectionReference;
if (powerText.includes('pathway') || (pathwayRef && !pathwayRef.startsWith('__'))) surfaces.add('pathway');
const route = config.design?.route;
if (route === 'claude-design' || exists('.claude/skills/design-system')) surfaces.add('claude-design');
if (surfaces.has('claude-design') || route === 'tkui') surfaces.add('design');

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.power', '.update-libraries-backup', '.vite', 'out']);
function walk(dir, acc = []) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return acc; }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(full, acc); }
    else if (e.isFile()) acc.push(full);
  }
  return acc;
}
const all = walk(ROOT);
const isGenerated = (r) => r.startsWith('src/generated/');
const code = all.filter((f) => /\.(tsx?|jsx?|mjs|cjs)$/.test(f)).map((f) => ({ f, r: rel(f) }))
  .filter(({ r }) => r.startsWith('src/') && !isGenerated(r));
const sqlFiles = all.filter((f) => f.endsWith('.sql')).map((f) => ({ f, r: rel(f) }));
const styleFiles = all.filter((f) => /\.(css|scss)$/.test(f)).map((f) => ({ f, r: rel(f) })).filter(({ r }) => r.startsWith('src/'));
const cache = new Map();
const text = (f) => { if (!cache.has(f)) cache.set(f, read(f) ?? ''); return cache.get(f); };

// The Snowflake helper is whichever file defines queryAll (src/services/snowflake.ts in the template;
// older projects keep it elsewhere) and the SQL file is any src/**/sql.ts — judge by role, not path.
const HELPERS = new Set(code.filter(({ f, r }) => r === 'src/services/snowflake.ts' ||
  /\b(?:async\s+)?function\s+queryAll\b|\bqueryAll\s*[:=]\s*(?:async\b|\()/.test(text(f))).map(({ r }) => r));
const SQL_FILES = new Set(code.filter(({ r }) => /(^|\/)sql\.ts$/.test(r)).map(({ r }) => r));
const isHelper = (r) => HELPERS.has(r);
const isSqlFile = (r) => SQL_FILES.has(r);

// line iterator that skips comment-only lines (// … , /* … , * …)
function* codeLines(f) {
  const lines = text(f).split(/\r?\n/);
  let inBlock = false;
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (inBlock) { if (t.includes('*/')) inBlock = false; continue; }
    if (t.startsWith('/*')) { if (!t.includes('*/')) inBlock = true; continue; }
    if (t.startsWith('//') || t.startsWith('*')) continue;
    yield [i + 1, lines[i]];
  }
}

// ---------------------------------------------------------------- findings
const findings = [];
const totals = {};
const ran = new Set();
const active = (id) => {
  const r = RULES.find((x) => x.id === id);
  if (opt.only && !opt.only.has(id)) return false;
  if (opt.skip?.has(id)) return false;
  if (r.surface !== 'always' && !surfaces.has(r.surface)) return false;
  ran.add(id);
  return true;
};
function hit(id, file, line, snippet, note) {
  totals[id] = (totals[id] ?? 0) + 1;
  if (totals[id] > opt.max) return;
  const r = RULES.find((x) => x.id === id);
  findings.push({
    rule: id, severity: r.severity, ref: r.ref, file, line: line ?? null,
    text: snippet ? snippet.trim().slice(0, 200) : null, note: note ?? r.title,
  });
}
const grepCode = (id, re, filter = () => true, note) => {
  for (const { f, r } of code.filter(filter)) for (const [n, l] of codeLines(f)) if (re.test(l)) hit(id, r, n, l, note);
};
const importRe = (spec) => new RegExp(`(?:from\\s+|import\\s*\\(\\s*|require\\s*\\(\\s*|import\\s+)['"]${spec}`);

// --- pdp:snowflake ------------------------------------------------
if (active('SF1')) grepCode('SF1', /\bTK(DEV|PRO)_/);
if (active('SF1B')) {
  const prefixFile = code.find(({ r }) => /(^|\/)envPrefix\.ts$/.test(r));
  if (prefixFile && !/\bmayFallBack\s*\(/.test(text(prefixFile.f))) hit('SF1B', prefixFile.r, null, null, 'envPrefix.ts falls back to TKDEV in every environment — take master\'s copy (throws outside DEV/TEST)');
  for (const { f, r } of code.filter(({ r }) => !r.startsWith('src/permissions/'))) for (const [n, l] of codeLines(f)) {
    if (/<AuthBootstrap\b/.test(l) && !/\bprepare=\{\s*getEnvPrefix\s*\}/.test(l)) hit('SF1B', r, n, l, '<AuthBootstrap> has no prepare={getEnvPrefix} — the PROD prefix error would surface mid-app, not at startup');
  }
}

if (active('SF2')) {
  grepCode('SF2', /\b(ExecuteSqlStatement|GetResults)\b/, ({ r }) => !isHelper(r));
  grepCode('SF2', /Snowflake(Read|Write|Delete)?Service\b/, ({ r }) => !isHelper(r));
}
// Any query*/first/single function in the helper is a candidate second read path, except the query*
// functions master's own helper ships that are not reads. Add a name here only when
// templates/src/services/snowflake.ts ships it and it reads nothing.
const SF2B_NOT_READS = new Set([
  'queryAll', // the read path itself
  'queryTag', // builds the QUERY_TAG every statement carries (pdp:snowflake rule 11)
]);
const SF2B_DECLS = [
  /\bfunction(?:\s*\*\s*|\s+)(query\w*|first|single)\s*[<(]/, // function query(…) · async function first<T>(…)
  /\b(?:const|let|var)\s+(query\w*|first|single)\s*(?::.*?)?=\s*(?:async\s*)?(?:<[^>]*>\s*)?(?:\(|\w+\s*=>)/, // const queryOne = async <T>(…) =>
  /^\s*(?:(?:public|private|protected|static)\s+)*async\s+(query\w*|first|single)\s*[<(]/, // { async queryTop(…) { … } }
  /\b(query\w*|first|single)\s*:\s*async\b/, // { query: async (…) => … }
];
if (active('SF2B')) {
  for (const sf of code.filter(({ r }) => isHelper(r))) for (const [n, l] of codeLines(sf.f)) {
    const name = SF2B_DECLS.map((re) => l.match(re)?.[1]).find(Boolean);
    if (name && !SF2B_NOT_READS.has(name)) hit('SF2B', sf.r, n, l, `${name}() — a read helper beside queryAll(); delete it, read through queryAll() and bound the read in SQL`);
  }
}

const SQL_RE = /\b(?:SELECT\s+(?:DISTINCT\b|TOP\b|[\w*"])|INSERT\s+INTO\b|UPDATE\s+[\w."${}]+\s+SET\b|DELETE\s+FROM\b|MERGE\s+INTO\b|TRUNCATE(?:\s+TABLE)?\s+[\w."${}]|CREATE\s+(?:OR\s+REPLACE\s+)?(?:TABLE|TASK|SCHEMA|VIEW)\b)/;
if (active('SF3')) grepCode('SF3', SQL_RE, ({ r }) => !isSqlFile(r), null);

// Rule 12: any clustering key. DROP CLUSTERING KEY (the fix) does not match.
const CLUSTER_RE = /\bCLUSTER\s+BY\b|\bRESUME\s+RECLUSTER\b/i;

if (active('SF4')) {
  for (const { f, r } of code.filter(({ r }) => !isHelper(r))) for (const [n, l] of codeLines(f)) {
    if ((/new Date\(/.test(l) && /\*\s*1000\b/.test(l)) || /dayjs\.unix\(/.test(l) || /dayjs\([^)]*\*\s*1000/.test(l)) hit('SF4', r, n, l);
  }
}

// sql.ts builder classification, used by SF7
function sqlBuilders() {
  const s = code.find(({ r }) => isSqlFile(r));
  if (!s) return null;
  const lines = text(s.f).split(/\r?\n/);
  const out = new Map();
  let cur = null;
  const startRe = /^\s*(?:(?:export\s+)?(?:async\s+)?function\s+(\w+)|(\w+)\s*\([^)]*\)\s*(?::\s*\w+)?\s*\{|(\w+)\s*:\s*(?:\([^)]*\)|\w+)\s*=>)/;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(startRe);
    if (m && !/^\s*(if|for|while|switch|return|catch)\b/.test(lines[i])) { cur = { name: m[1] || m[2] || m[3], line: i + 1, body: '' }; out.set(cur.name, cur); }
    if (cur) cur.body += lines[i] + '\n';
  }
  for (const b of out.values()) {
    const v = b.body.match(/\b(SELECT|WITH|INSERT|UPDATE|MERGE|DELETE|TRUNCATE)\b/);
    b.verb = v ? v[1] : null;
    b.mergeDelete = /\bMERGE\b[\s\S]*\bTHEN\s+DELETE\b/.test(b.body);
  }
  return { file: s.r, builders: out };
}

if (active('SF7')) {
  const sb = sqlBuilders();
  if (sb) {
    for (const b of sb.builders.values()) if (b.mergeDelete) hit('SF7', sb.file, b.line, `${b.name}()`, 'MERGE … WHEN MATCHED THEN DELETE — split into a MERGE (write) and a DELETE (delete)');
    const verbOf = (name) => sb.builders.get(name)?.verb;
    for (const { f, r } of code) {
      const src = text(f);
      const re = /\.(execute|queryAll)\s*(?:<[^>]*>)?\s*\(/g;
      let m;
      while ((m = re.exec(src))) {
        // capture the call up to its matching paren
        let depth = 0, j = m.index + m[0].length - 1, end = Math.min(src.length, j + 800);
        for (; j < end; j++) { if (src[j] === '(') depth++; else if (src[j] === ')') { depth--; if (depth === 0) break; } }
        const call = src.slice(m.index, j + 1);
        const line = src.slice(0, m.index).split('\n').length;
        const names = [...call.matchAll(/\bsql\.(\w+)\s*\(/g)].map((x) => x[1]);
        const verbs = names.map(verbOf).filter(Boolean);
        const del = /role\s*:\s*['"]delete['"]/.test(call);
        if (m[1] === 'execute') {
          if (verbs.some((v) => v === 'DELETE' || v === 'TRUNCATE') && !del) hit('SF7', r, line, call.split('\n')[0], 'DELETE/TRUNCATE via execute() without { role: \'delete\' } — it leaves over the write connection');
          if (verbs.some((v) => v === 'SELECT' || v === 'WITH')) hit('SF7', r, line, call.split('\n')[0], 'SELECT via execute() — reads go through queryAll()');
          if (del && verbs.some((v) => ['INSERT', 'UPDATE', 'MERGE'].includes(v))) hit('SF7', r, line, call.split('\n')[0], 'INSERT/UPDATE/MERGE sent over the delete connection — never widen a connection');
        } else if (verbs.some((v) => ['INSERT', 'UPDATE', 'MERGE', 'DELETE', 'TRUNCATE'].includes(v))) {
          hit('SF7', r, line, call.split('\n')[0], 'DML via queryAll() — queryAll is read-only; use execute()');
        }
      }
    }
  }
}
if (active('SF7S') && exists('src/generated/services/SnowflakeService.ts')) hit('SF7S', 'src/generated/services/SnowflakeService.ts', null, null);

// --- DDL (docs/sql/**) ---------------------------------------------
function statements(src) {
  // strip comments, split on top-level semicolons (good enough for review scripts)
  const clean = src.replace(/\/\*[\s\S]*?\*\//g, (s) => s.replace(/[^\n]/g, ' ')).replace(/--[^\n]*/g, (s) => ' '.repeat(s.length));
  const out = [];
  let start = 0, q = null;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === "'" || c === '"') { q = c; continue; }
    if (c === ';') { out.push({ text: clean.slice(start, i), line: clean.slice(0, start).split('\n').length }); start = i + 1; }
  }
  if (clean.slice(start).trim()) out.push({ text: clean.slice(start), line: clean.slice(0, start).split('\n').length });
  return out.map((s) => ({ ...s, line: s.line + (s.text.match(/^\s*/)[0].split('\n').length - 1) }));
}
function splitTopLevel(s) {
  const parts = [];
  let depth = 0, q = null, cur = '';
  for (const c of s) {
    if (q) { cur += c; if (c === q) q = null; continue; }
    if (c === "'" || c === '"') { q = c; cur += c; continue; }
    if (c === '(') depth++;
    if (c === ')') depth--;
    if (c === ',' && depth === 0) { parts.push(cur); cur = ''; continue; }
    cur += c;
  }
  if (cur.trim()) parts.push(cur);
  return parts;
}
for (const { f, r } of sqlFiles) {
  const stmts = statements(text(f));
  const fileText = text(f);
  for (const st of stmts) {
    const t = st.text;
    if (active('SF6A') && /\bCREATE\s+(?:OR\s+REPLACE\s+)?SCHEMA\b/i.test(t)) hit('SF6A', r, st.line, t.trim().split('\n')[0]);
    if (/\b(IDENTITY|AUTOINCREMENT)\b|\bCREATE\s+(?:OR\s+REPLACE\s+)?SEQUENCE\b|\.NEXTVAL\b/i.test(t) && active('SF6C')) hit('SF6C', r, st.line, t.trim().split('\n')[0], 'IDENTITY/AUTOINCREMENT/SEQUENCE — primary keys are GUIDs');
    const ct = t.match(/\bCREATE\s+(?:OR\s+REPLACE\s+)?(?:TRANSIENT\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([\w."$]+)\s*\(/i);
    if (ct && !/\bAS\s+SELECT\b/i.test(t)) {
      const open = t.indexOf('(', ct.index + ct[0].length - 1);
      let depth = 0, close = open;
      for (; close < t.length; close++) { if (t[close] === '(') depth++; else if (t[close] === ')') { depth--; if (depth === 0) break; } }
      const body = t.slice(open + 1, close);
      const parts = splitTopLevel(body).map((p) => p.trim()).filter(Boolean);
      const cols = parts.filter((p) => !/^(CONSTRAINT|PRIMARY\s+KEY|FOREIGN\s+KEY|UNIQUE|CHECK)\b/i.test(p));
      const tableLevelPk = parts.find((p) => /PRIMARY\s+KEY\s*\(/i.test(p) && /^(CONSTRAINT|PRIMARY)/i.test(p));
      const pkCols = new Set();
      if (tableLevelPk) for (const c of tableLevelPk.match(/PRIMARY\s+KEY\s*\(([^)]*)\)/i)[1].split(',')) pkCols.add(c.trim().replace(/"/g, '').toUpperCase());
      for (const c of cols) {
        const name = c.split(/\s+/)[0].replace(/"/g, '');
        const lineOf = st.line + t.slice(0, t.indexOf(c)).split('\n').length - 1;
        if (active('SF6B') && !/\bCOMMENT\s+'/i.test(c)) hit('SF6B', r, lineOf, `${ct[1]}.${name}`);
        if (active('SF9A') && /\bTIMESTAMP(_NTZ|_LTZ)?\b(?!_TZ)/i.test(c.replace(/\b(CURRENT_TIMESTAMP|TO_TIMESTAMP\w*)\b/gi, '')) && !/\bTIMESTAMP_TZ\b/i.test(c)) hit('SF9A', r, lineOf, `${ct[1]}.${name}: ${c.split(/\s+/).slice(1, 3).join(' ')}`);
        const isPk = /\bPRIMARY\s+KEY\b/i.test(c) || pkCols.has(name.toUpperCase());
        if (isPk && active('SF6C')) {
          const missing = [];
          if (!/\bVARCHAR\s*\(\s*36\s*\)/i.test(c)) missing.push('VARCHAR(36)');
          if (!/\bNOT\s+NULL\b/i.test(c)) missing.push('NOT NULL');
          if (!/\bDEFAULT\s+UUID_STRING\s*\(\s*\)/i.test(c)) missing.push('DEFAULT UUID_STRING()');
          if (missing.length) hit('SF6C', r, lineOf, `${ct[1]}.${name}`, `primary key missing ${missing.join(', ')}`);
        }
      }
    } else if (active('SF9A') && /\bALTER\s+TABLE\b[\s\S]*\bADD\s+(?:COLUMN\s+)?[\w"]+\s+TIMESTAMP(_NTZ|_LTZ)?\b(?!_TZ)/i.test(t)) {
      hit('SF9A', r, st.line, t.trim().split('\n')[0]);
    }
    if (active('SF12') && CLUSTER_RE.test(t)) {
      const body = t.replace(/^\s+/, '').split('\n'); // st.line is already the first non-blank line
      const at = body.findIndex((l) => CLUSTER_RE.test(l));
      hit('SF12', r, st.line + Math.max(at, 0), body[Math.max(at, 0)]);
    }
    if (active('SF11B') && /\bCREATE\s+(?:OR\s+REPLACE\s+)?TASK\b/i.test(t) && !/\bQUERY_TAG\s*=\s*'[^']*"app"\s*:/i.test(t)) {
      hit('SF11B', r, st.line, t.trim().split('\n')[0]);
    }
    if (active('SF8') && /\bCREATE\s+(?:OR\s+REPLACE\s+)?TASK\b/i.test(t)) {
      const head = t.trim().split('\n')[0];
      const ex = t.match(/\bEXECUTE\s+AS\s+USER\s+("?)([\w$]+)\1/i);
      const pre = (t.match(/\bTK(DEV|PRO)_/) ?? fileText.match(/\bTK(DEV|PRO)_/))?.[1];
      const want = pre === 'PRO' ? 'SA_PRO_POWERAPPS' : pre === 'DEV' ? 'SA_DEV_POWERAPPS' : null;
      if (!ex) hit('SF8', r, st.line, head, `no EXECUTE AS USER clause${want ? ` — needs EXECUTE AS USER "${want}"` : ''}`);
      else {
        if (want && ex[2].toUpperCase() !== want) hit('SF8', r, st.line, head, `impersonates ${ex[2]} but targets TK${pre}_ — needs "${want}"`);
        if (!ex[1] || ex[2] !== ex[2].toUpperCase()) hit('SF8', r, st.line, head, 'service account must be a quoted upper-case identifier');
      }
    }
  }
}

// Only files that talk to Snowflake (import the helper or sql.ts) — a toISOString() in a log line or a
// mock is not a rule-9 matter. The model sweeps the rest of rule 9 by reading.
const touchesSnowflake = ({ f, r }) => !isHelper(r) &&
  /(?:from\s+|import\s*\(\s*)['"][^'"]*\/(?:snowflake|sql)['"]/.test(text(f));
if (active('SF9B')) grepCode('SF9B', /\.toISOString\(|\.getUTC\w+\(/, touchesSnowflake);
if (active('SF9C')) {
  for (const s of code.filter(({ r }) => isSqlFile(r))) for (const [n, l] of codeLines(s.f)) if (/\bTO_CHAR\s*\(|\bCURRENT_TIMESTAMP\b|\bSYSDATE\s*\(/i.test(l)) hit('SF9C', s.r, n, l);
}

// Rule 11: the helper tags every statement it sends; nothing else touches QUERY_TAG.
if (active('SF11A')) {
  for (const h of code.filter(({ r }) => isHelper(r))) {
    const t = text(h.f);
    if (!/\bExecuteSqlStatement\b/.test(t) || /\bquery_tag\s*:/.test(t)) continue;
    const line = t.split(/\r?\n/).findIndex((l) => /\bExecuteSqlStatement\b/.test(l) && !/^\s*(\*|\/\/)/.test(l));
    hit('SF11A', h.r, line >= 0 ? line + 1 : null, line >= 0 ? t.split(/\r?\n/)[line] : null);
  }
}
if (active('SF11C')) grepCode('SF11C', /\bQUERY_TAG\b/i, ({ r }) => !isHelper(r));

// Rule 12 in app code (DDL files are checked statement by statement above).
if (active('SF12')) grepCode('SF12', CLUSTER_RE);

// Rule 10: a developer's informed decision is recorded at the call site — skip the lines it covers.
const ACCEPTED_RE = /(?:SNOWFLAKE\.md|pdp:snowflake|phabric-development-toolkit:snowflake) rule 10\s*[—-]\s*accepted/i;
const accepted = (f, n) => text(f).split(/\r?\n/).slice(Math.max(0, n - 2), n).some((l) => ACCEPTED_RE.test(l));
if (active('SF10A')) {
  for (const s of code.filter(({ r }) => isSqlFile(r))) for (const [n, l] of codeLines(s.f)) {
    if (/\bSELECT\s+(?:DISTINCT\s+)?(?:[\w"]+\.)?\*/i.test(l) && !accepted(s.f, n)) hit('SF10A', s.r, n, l);
  }
}
if (active('SF10B')) {
  const LOOP_RE = /\bfor\s*(?:await\s*)?\(|\bwhile\s*\(|\.(?:forEach|map|flatMap)\s*\(/;
  const CALL_RE = /\b(?:queryAll|execute)\s*[<(]/;
  for (const { f, r } of code.filter(touchesSnowflake)) {
    const lines = [...codeLines(f)];
    const seen = new Set();
    lines.forEach(([n, l], i) => {
      const loop = LOOP_RE.exec(l);
      if (!loop) return;
      // Same line: the call must come after the loop opener — `(await queryAll(…)).map(…)` maps a result.
      // Following lines count only when the loop line opens a body.
      const after = l.slice(loop.index);
      const body = /(?:\{|=>|\()\s*$/.test(l) ? lines.slice(i + 1, i + 7) : [];
      const call = CALL_RE.test(after) ? [n, l] : body.find(([, w]) => CALL_RE.test(w));
      if (!call || seen.has(call[0]) || accepted(f, call[0])) return;
      seen.add(call[0]);
      hit('SF10B', r, call[0], call[1], `inside the loop at line ${n}`);
    });
  }
}
if (active('SF10C')) {
  for (const { f, r } of code.filter(({ r }) => !r.startsWith('src/features/app-update/'))) for (const [n, l] of codeLines(f)) {
    if (accepted(f, n)) continue;
    if (/\brefetchInterval\s*:(?!\s*(?:false|0)\b)/.test(l)) hit('SF10C', r, n, l, 'refetchInterval — is this a Snowflake read on a timer, for every open session?');
    else if (/\bsetInterval\s*\(/.test(l) && touchesSnowflake({ f, r })) hit('SF10C', r, n, l);
  }
}

// --- CLAUDE.md (constitution) ---------------------------------------
if (active('C1')) grepCode('C1', importRe('@mantine/'));
if (active('C2')) {
  const allow = readJson(path.join(ROOT, 'approved-packages.json')) ?? {};
  const banned = (allow.explicitlyNotApproved ?? []).map((x) => x.name).filter((n) => !n.startsWith('@mantine/'));
  const prefixes = (allow.notApprovedPrefixes ?? []).map((x) => x.prefix).filter((p) => p !== '@mantine/');
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  const alt = [...banned.map((n) => `${esc(n)}(?:['"/])`), ...prefixes.map((p) => esc(p))];
  if (alt.length) grepCode('C2', new RegExp(`(?:from\\s+|import\\s*\\(\\s*|require\\s*\\(\\s*|import\\s+)['"](?:${alt.join('|')})`));
}
if (active('C3')) {
  grepCode('C3', /(?:from\s+|import\s*\(\s*)['"][^'"]*\/generated\//,
    ({ r }) => !r.startsWith('src/services/') && !r.startsWith('src/permissions/'));
}
if (active('C4')) grepCode('C4', /(?<![\w.])fetch\s*\(|\baxios\b/);
if (active('C5')) {
  const used = code.some(({ f, r }) => !r.startsWith('src/permissions/') && /<AuthBootstrap\b/.test(text(f)));
  if (!used) hit('C5', 'src/App.tsx', null, null);
}
if (active('C6')) {
  for (const { f, r } of code) {
    const t = text(f);
    if ((/<Route\b/.test(t) || /create(Browser|Hash|Memory)Router\s*\(/.test(t)) && !/PermissionGate|usePermissions/.test(t)) {
      const n = t.split(/\r?\n/).findIndex((l) => /<Route\b|create(Browser|Hash|Memory)Router/.test(l)) + 1;
      hit('C6', r, n, null, 'routes here never mention PermissionGate/usePermissions — confirm each routed element is gated');
    }
  }
}
if (active('C7')) {
  grepCode('C7', /new\s+MockAuthProvider\s*\(/, ({ r }) => !r.startsWith('src/permissions/providers/'));
  grepCode('C7', /(?:true|1)\s*\|\|\s*import\.meta\.env\.DEV|import\.meta\.env\.DEV\s*\|\|\s*(?:true|1)\b|import\.meta\.env\.PROD\s*&&\s*false/);
}
if (active('C8')) {
  const s = pkg.scripts ?? {};
  if (!s['check-packages']) hit('C8', 'package.json', null, null, 'no "check-packages" script (node scripts/check-packages.mjs)');
  if (surfaces.has('snowflake') && !s['split-snowflake']) hit('C8', 'package.json', null, null, 'no "split-snowflake" script (node scripts/split-snowflake-datasources.mjs)');
}

// --- App updates ---------------------------------------------------------
if (active('U1')) {
  const notice = 'src/features/app-update/components/AppUpdateNotice.tsx';
  if (exists(notice)) {
    const mounts = [];
    for (const { f, r } of code) if (r !== notice) for (const [n, l] of codeLines(f)) if (/<AppUpdateNotice\b/.test(l)) mounts.push([r, n, l]);
    if (mounts.length === 0) hit('U1', notice, null, null, 'AppUpdateNotice exists but is never mounted');
    if (mounts.length > 1) for (const [r, n, l] of mounts) hit('U1', r, n, l, `mounted ${mounts.length} times — exactly once, in the app shell`);
  } else if (exists(`${notice}.template`)) {
    if (exists('src/ui/UpdateNotice.tsx')) hit('U1', `${notice}.template`, null, null, 'UpdateNotice is vendored but the .template was never renamed and mounted (setup step 11a item 4)');
    else if (surfaces.has('claude-design')) hit('U1', `${notice}.template`, null, null, 'no UpdateNotice vendored yet — users are never told about new versions (run /resync-design)');
  } else if (exists('src/services/appVersion.ts')) {
    hit('U1', 'src/features/app-update/', null, null, 'version polling service present but the app-update feature is missing');
  } else {
    hit('U1', 'src/services/appVersion.ts', null, null, 'version polling is not installed (mandatory — /resync-master adopts it)');
  }
}
if (active('U2')) grepCode('U2', /(?<![\w.])fetch\s*\(/, ({ r }) => r === 'src/services/appVersion.ts' || r.startsWith('src/features/app-update/'));
if (active('U3')) {
  const rolesFile = 'src/permissions/roles.json';
  const roles = readJson(path.join(ROOT, rolesFile));
  if (roles?.roles) {
    for (const role of roles.roles) {
      const tp = role.tablePrivileges ?? [];
      const has = (table, depth) => tp.some((p) => String(p.table).toLowerCase() === table.toLowerCase() &&
        (p.actions ?? []).includes('read') && (!depth || String(p.depth).toLowerCase() === depth.toLowerCase()));
      if (!has('CanvasApp')) hit('U3', rolesFile, null, role.name, 'missing { "table": "CanvasApp", "actions": ["read"], "depth": "Basic" }');
      if (surfaces.has('snowflake') && !has('EnvironmentVariableDefinition', 'Global')) hit('U3', rolesFile, null, role.name, 'missing { "table": "EnvironmentVariableDefinition", "actions": ["read"], "depth": "Global" } — PROD would read DEV data');
    }
  } else if (exists('src/permissions')) hit('U3', rolesFile, null, null, 'roles.json missing or unreadable');
}
if (active('U4')) {
  for (const { f, r } of code) {
    if (r.startsWith('src/ui/') || r.startsWith('src/permissions/') || r.startsWith('src/features/app-update/')) continue;
    const t = text(f);
    if (/\bisDirty\b|\buseForm\s*\(/.test(t) && !/useUpdatePause/.test(t)) hit('U4', r, null, null, 'editable form without useUpdatePause(isDirty)');
    if (/<(Modal|Drawer|Dialog)\b[^>]*\bopen(ed)?\s*=/.test(t) && !/useUpdateHold/.test(t)) hit('U4', r, null, null, 'modal/drawer without useUpdateHold(isOpen)');
  }
}

// --- pdp:pathway -------------------------------------------------------------
if (active('P1')) {
  const keyRe = /pwk_(live|test|dev)_[A-Za-z0-9]{6,}/;
  for (const f of all) {
    if (/\.(png|jpe?g|gif|ico|woff2?|ttf|zip|pdf|lock)$/i.test(f)) continue;
    const r = rel(f);
    if (r === 'package-lock.json') continue;
    const t = text(f);
    if (!keyRe.test(t)) continue;
    t.split(/\r?\n/).forEach((l, i) => { if (keyRe.test(l)) hit('P1', r, i + 1, l.replace(/(pwk_\w{4})\w+/, '$1…')); });
  }
}
if (active('P2')) {
  const mounts = [];
  for (const { f, r } of code) {
    if (/PathwaySupport(Dialog)?\.tsx$/.test(r)) continue;
    for (const [n, l] of codeLines(f)) if (/<PathwaySupport(Dialog)?\b/.test(l)) mounts.push([r, n, l]);
  }
  if (mounts.length === 0) hit('P2', 'src/', null, null, 'support button never mounted');
  if (mounts.length > 1) for (const [r, n, l] of mounts) hit('P2', r, n, l, `mounted ${mounts.length} times — exactly once, in the app shell`);
}
if (active('P3')) grepCode('P3', /SCXPathwayTicketsService|scxpathway\.com/i, ({ r }) => r !== 'src/services/pathway.ts');
if (active('P4')) {
  for (const { f, r } of code) if (/PathwaySupport(Dialog)?\.tsx$/.test(r)) {
    const t = text(f);
    const miss = ['useUpdateHold', 'useUpdatePause'].filter((h) => !t.includes(h));
    if (miss.length) hit('P4', r, null, null, `missing ${miss.join(' and ')}`);
  }
}
if (active('P5')) {
  const SHARED_REF = 'tmx_SCXPathwayTicketsGeneral';
  if (pathwayRef && !pathwayRef.startsWith('__') && pathwayRef !== SHARED_REF) hit('P5', 'project.config.json', null, null, `pathway.connectionReference is '${pathwayRef}'`);
  const power = readJson(path.join(ROOT, 'power.config.json'));
  for (const ref of Object.values(power?.connectionReferences ?? {})) {
    const name = ref?.xrmConnectionReferenceLogicalName;
    if (/pathway/i.test(ref?.id ?? '') && name && name !== SHARED_REF) hit('P5', 'power.config.json', null, null, `Pathway data source bound to '${name}'`);
  }
  for (const stage of ['test', 'prod']) {
    const settings = readJson(path.join(ROOT, 'deployment-settings', `${stage}.json`));
    for (const cr of settings?.ConnectionReferences ?? []) {
      if (/pathway/i.test(`${cr?.LogicalName ?? ''} ${cr?.ConnectorId ?? ''}`)) hit('P5', `deployment-settings/${stage}.json`, null, null, `ConnectionReferences entry '${cr.LogicalName}' — the shared reference needs no mapping`);
    }
  }
}
// The CLI never writes sharedConnectionId for the API-key Pathway connector, and push resolves the
// reference only through it.
if (active('P6')) {
  const power = readJson(path.join(ROOT, 'power.config.json'));
  for (const ref of Object.values(power?.connectionReferences ?? {})) {
    if (!/pathway/i.test(ref?.id ?? '')) continue;
    const name = ref.xrmConnectionReferenceLogicalName ?? ref.id;
    if (!ref.sharedConnectionId) hit('P6', 'power.config.json', null, null, `'${name}' has no sharedConnectionId`);
    else if (!ref.sharedConnectionId.toLowerCase().startsWith(`${ref.id}/connections/`.toLowerCase())) hit('P6', 'power.config.json', null, null, `'${name}' sharedConnectionId is not a connection of ${ref.id}`);
  }
}

// --- Design ------------------------------------------------------------------
const dsDir = '.claude/skills/design-system';
if (active('D1') && exists(`${dsDir}/colors_and_type.css`)) {
  const imported = code.some(({ f }) => /colors_and_type\.css['"]/.test(text(f))) || styleFiles.some(({ f }) => /colors_and_type\.css/.test(text(f)));
  if (!imported) hit('D1', 'src/main.tsx', null, null);
}
if (active('D2') && exists(`${dsDir}/_adherence.oxlintrc.json`) && !pkg.scripts?.['lint:ds']) hit('D2', 'package.json', null, null);
if (active('D3') && exists('src/ui')) {
  const vendored = all.some((f) => rel(f).startsWith('src/ui/') && /\.tsx$/.test(f));
  if (vendored && !exists('src/ui/VERSIONS.json')) hit('D3', 'src/ui/', null, null);
}
if (active('D4')) {
  const hex = /(?:['"`:\s(,])#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b(?![\w-])/;
  for (const { f, r } of [...code, ...styleFiles]) {
    if (r.startsWith('src/ui/') || r.includes('colors_and_type') || r.startsWith('src/permissions/')) continue;
    // var(--token, #hex) is token use with a fallback, not a raw colour
    for (const [n, l] of codeLines(f)) if (hex.test(l.replace(/var\([^()]*\)/g, ''))) hit('D4', r, n, l);
  }
}

// ---------------------------------------------------------------- report
const order = { blocker: 0, major: 1, minor: 2 };
findings.sort((a, b) => order[a.severity] - order[b.severity] || a.rule.localeCompare(b.rule) || a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0));
const counts = { blocker: 0, major: 0, minor: 0 };
for (const [id, n] of Object.entries(totals)) counts[RULES.find((r) => r.id === id).severity] += n;
const notRun = RULES.filter((r) => !ran.has(r.id)).map((r) => ({
  id: r.id,
  reason: opt.only && !opt.only.has(r.id) ? 'not in --only' : opt.skip?.has(r.id) ? '--skip' : `surface "${r.surface}" not present`,
}));
const report = {
  ok: true,
  project: ROOT.split(path.sep).join('/'),
  surfaces: [...surfaces].filter((s) => s !== 'design'),
  designRoute: route ?? null,
  scanned: { code: code.length, sql: sqlFiles.length, styles: styleFiles.length },
  counts,
  totalsByRule: totals,
  truncated: Object.entries(totals).filter(([, n]) => n > opt.max).map(([id, n]) => ({ rule: id, total: n, listed: opt.max })),
  rulesRun: [...ran],
  rulesNotRun: notRun,
  findings,
};

if (opt.json) console.log(JSON.stringify(report, null, 2));
else {
  console.log(`surfaces: ${report.surfaces.join(', ') || 'none'}   scanned ${code.length} source, ${sqlFiles.length} SQL, ${styleFiles.length} style file(s)`);
  console.log(`candidates: ${counts.blocker} blocker, ${counts.major} major, ${counts.minor} minor\n`);
  let last = null;
  for (const x of findings) {
    if (x.rule !== last) { const r = RULES.find((y) => y.id === x.rule); console.log(`[${x.severity}] ${x.rule} ${r.ref} — ${r.title}${totals[x.rule] > opt.max ? ` (${totals[x.rule]} total, first ${opt.max} listed)` : ''}`); last = x.rule; }
    console.log(`   ${x.file}${x.line ? ':' + x.line : ''}${x.note !== RULES.find((r) => r.id === x.rule).title ? '  — ' + x.note : ''}${x.text ? '\n      ' + x.text : ''}`);
  }
  const unplanned = notRun.filter((n) => n.reason !== 'not in --only');
  if (unplanned.length) console.log(`\nnot run: ${unplanned.map((n) => `${n.id} (${n.reason})`).join(', ')}`);
}
process.exit(opt.strict && counts.blocker > 0 ? 1 : 0);
