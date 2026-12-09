#!/usr/bin/env node
/* ============================================================================
   user-guide / detect.mjs — decides, deterministically, what the User Guide work
   in a project is. Read-only. No dependencies.

     node <skill>/scripts/detect.mjs [projectRoot]   (default: cwd)

   Prints a JSON report and ends with `MODE: <NEW|MIGRATE|REPAIR|UPDATE|NO_APP>`.
   The mode is a pure function of what is on disk:

     NO_APP   no React app found (no package.json with a react dependency)
     NEW      no canonical guide files, and no other in-app help
     MIGRATE  no canonical guide files, but some other in-app help/guide exists
     REPAIR   some canonical CORE files exist, but not all of them
     UPDATE   every canonical CORE file exists

   Same inputs, same answer — the skill acts on the mode, never on a judgement call.
   ============================================================================ */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const root = process.argv[2] ?? process.cwd()
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.vite', 'out', 'bin', 'obj', '.next'])

function walk(dir, out = [], depth = 0) {
  if (depth > 12) return out
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const e of entries) {
    if (SKIP.has(e.name) || e.name.startsWith('.') && e.name !== '.claude') continue
    const p = join(dir, e.name)
    if (e.isDirectory()) walk(p, out, depth + 1)
    else out.push(p)
  }
  return out
}

const read = p => {
  try {
    return readFileSync(p, 'utf8')
  } catch {
    return ''
  }
}
const rel = p => relative(root, p).split(sep).join('/')

/* ---- 1. The app(s) ------------------------------------------------------- */
const allFiles = walk(root)
const apps = allFiles
  .filter(p => p.endsWith(`${sep}package.json`) || p === join(root, 'package.json'))
  .map(p => {
    let pkg = {}
    try {
      pkg = JSON.parse(read(p))
    } catch {
      /* not JSON */
    }
    const deps = { ...pkg.dependencies, ...pkg.devDependencies }
    return { dir: p.slice(0, -'package.json'.length - 1) || root, pkg, deps }
  })
  .filter(a => a.deps && a.deps.react)

if (apps.length === 0) {
  console.log(JSON.stringify({ root, apps: [] }, null, 2))
  console.log('MODE: NO_APP')
  process.exit(0)
}

/* ---- 2. Canonical files -------------------------------------------------- */
/* CORE: without any one of these the standard is not met. */
const CORE = [
  'UserGuideButton.tsx',
  'UserGuidePanel.tsx',
  'UserGuideProvider.tsx',
  'userGuideContext.ts',
  'HelpTip.tsx',
  'GuideRenderer.tsx',
  'sectionIds.ts',
  'types.ts',
  'inline.ts',
  'guideSearch.ts',
  'guide.css',
  'content/index.ts',
  'diagrams/Dissection.tsx',
  'diagrams/shapes.tsx',
  'diagrams/index.ts',
]
/* GUARDS: the tests that keep the guide honest. Missing ones are REPAIR items in UPDATE too. */
const GUARDS = [
  'guideContent.test.ts',
  'guideSearch.test.ts',
  'helpTip.test.tsx',
  'inline.test.ts',
  'userGuidePanel.test.tsx',
  'diagrams/dissection.test.tsx',
]

const reports = apps.map(app => {
  const files = allFiles.filter(p => p.startsWith(app.dir + sep))
  const srcFiles = files.filter(p => /\.(tsx?|jsx?|css)$/.test(p) && !p.includes(`${sep}node_modules${sep}`))

  /* The guide folder = the directory holding UserGuidePanel.tsx, else HelpTip.tsx, else content/index.ts next to sectionIds.ts. */
  const anchor =
    srcFiles.find(p => p.endsWith(`${sep}UserGuidePanel.tsx`)) ??
    srcFiles.find(p => p.endsWith(`${sep}HelpTip.tsx`)) ??
    srcFiles.find(p => p.endsWith(`${sep}sectionIds.ts`))
  const guideDir = anchor ? anchor.slice(0, anchor.lastIndexOf(sep)) : null
  const has = f => guideDir !== null && existsSync(join(guideDir, ...f.split('/')))
  const corePresent = CORE.filter(has)
  const coreMissing = CORE.filter(f => !has(f))
  const guardsMissing = GUARDS.filter(f => !has(f))

  /* ---- 3. Other in-app help (MIGRATE signals) ---------------------------- */
  const inGuide = p => guideDir !== null && p.startsWith(guideDir + sep)
  const legacy = []
  for (const p of srcFiles) {
    if (inGuide(p) || /\.test\.[tj]sx?$/.test(p) || p.endsWith('.css')) continue
    /* Comments stripped: a comment that MENTIONS the User Guide is not a second help system. */
    const text = read(p)
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/(^|[^:])\/\/.*$/gm, '$1')
    if (/user\s*guide|help\s*cent(er|re)|helpdesk|onboarding\s*tour|\bhelp(Panel|Drawer|Modal|Page|Tooltip)\b|\bTour\b|react-joyride|intro\.js|shepherd/i.test(text)) {
      const isCanonicalUse = /<(UserGuideButton|HelpTip|UserGuidePanel|UserGuideProvider)\b|useGuideLocation|from ['"][./]*guide\//.test(text)
      if (!isCanonicalUse) legacy.push(rel(p))
    }
  }
  const legacyDocs = files
    .filter(p => /(^|[\\/])(help|user-?guide|manual)[\\/].*\.(md|mdx|html)$/i.test(p) && !p.includes(`${sep}.claude${sep}`))
    .map(rel)

  /* ---- 4. Mode ----------------------------------------------------------- */
  let mode
  if (corePresent.length === CORE.length) mode = 'UPDATE'
  else if (corePresent.length > 0) mode = 'REPAIR'
  else if (legacy.length + legacyDocs.length > 0) mode = 'MIGRATE'
  else mode = 'NEW'

  /* ---- 5. Inventory of the existing guide (UPDATE / REPAIR) --------------- */
  const guide = {}
  if (guideDir) {
    const contentFiles = files.filter(p => p.startsWith(join(guideDir, 'content') + sep) && p.endsWith('.ts'))
    const idx = read(join(guideDir, 'content', 'index.ts'))
    guide.pages = (idx.match(/export const GUIDE[^=]*=\s*\[([^\]]*)\]/) ?? [, ''])[1]
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
    const topicStatus = { ready: [], coming: [] }
    for (const p of contentFiles) {
      const t = read(p)
      /* A topic is id · title · summary · status, so the nearest id before a status is the topic's. */
      for (const m of t.matchAll(/status:\s*'(ready|coming)'/g)) {
        const before = [...t.slice(0, m.index).matchAll(/\bid:\s*'([^']+)'/g)].pop()
        if (before) topicStatus[m[1]].push(before[1])
      }
    }
    guide.topicsReady = [...new Set(topicStatus.ready)]
    guide.topicsComing = [...new Set(topicStatus.coming)]
    const ids = read(join(guideDir, 'sectionIds.ts'))
    const sectionList = (ids.match(/GUIDE_SECTION_IDS\s*=\s*\[([\s\S]*?)\]\s*as const/) ?? [, ''])[1]
    guide.sectionCount = (sectionList.match(/'[^']+'/g) ?? []).length
    const dIds = read(join(guideDir, 'diagrams', 'ids.ts'))
    guide.diagramCount = (dIds.match(/\|\s*'[^']+'|=\s*'[^']+'/g) ?? []).length

    /* (?) placements per file, and the views that register their topic. */
    const helpTips = {}
    const locations = []
    const violations = []
    for (const p of srcFiles) {
      if (inGuide(p) || /\.test\.[tj]sx?$/.test(p)) continue
      const t = read(p)
      const n = [...t.matchAll(/<HelpTip\s+section="[^"]+"|\bhelp="[^"]+"/g)].length
      if (n) helpTips[rel(p)] = n
      if (/useGuideLocation\(/.test(t)) locations.push(rel(p))
      /* A (?) INSIDE a heading or label renames it — the rule the standard forbids. */
      if (/<(h[1-6]|label)\b[^>]*>(?:(?!<\/\1>)[\s\S]){0,300}?<HelpTip\b/.test(t)) violations.push(`${rel(p)}: HelpTip inside a heading/label`)
      if (/<UserGuideButton\b/.test(t)) guide.buttonMountedIn = [...(guide.buttonMountedIn ?? []), rel(p)]
      if (/<UserGuideProvider\b/.test(t)) guide.providerMountedIn = [...(guide.providerMountedIn ?? []), rel(p)]
    }
    for (const p of files.filter(inGuide)) {
      const t = read(p)
      if (/\.(svg|png|jpe?g|gif|webp)$/i.test(p)) violations.push(`${rel(p)}: image asset in the guide (diagrams are drawn in code)`)
      if (/import\s[^;]*['"][^'"]+\.(svg|png|jpe?g|gif|webp)(\?[^'"]*)?['"]/i.test(t)) violations.push(`${rel(p)}: imports an image file`)
    }
    const panel = read(join(guideDir, 'UserGuidePanel.tsx'))
    if (panel && !/title="User Guide"/.test(panel)) violations.push('UserGuidePanel.tsx: panel title is not "User Guide"')
    if (panel && !/width="half"/.test(panel)) violations.push('UserGuidePanel.tsx: panel is not width="half"')
    const btn = read(join(guideDir, 'UserGuideButton.tsx'))
    if (btn && !/>\s*User Guide\s*</.test(btn)) violations.push('UserGuideButton.tsx: label is not "User Guide"')
    if (btn && !/book-open/.test(btn)) violations.push('UserGuideButton.tsx: icon is not book-open')
    guide.helpTipsByFile = helpTips
    guide.helpTipTotal = Object.values(helpTips).reduce((a, b) => a + b, 0)
    guide.viewsRegisteringTopic = locations
    guide.violations = violations
  }

  /* ---- 6. Facts the build needs ------------------------------------------ */
  const viteConfig = files.find(p => /vite\.config\.(m?[jt]s)$/.test(p))
  const vite = read(viteConfig ?? '')
  const facts = {
    vite: Boolean(viteConfig),
    vitest: Boolean(app.deps.vitest),
    testingLibrary: Boolean(app.deps['@testing-library/react']),
    designSystemAlias: /['"]@ds['"]/.test(vite),
    powerAppsCodeApp: existsSync(join(app.dir, 'power.config.json')),
    routeFiles: srcFiles.filter(p => /[\\/](routes|router|AppRoutes)\.(tsx?|jsx?)$/.test(p)).map(rel),
    topbarCandidates: srcFiles.filter(p => /[\\/](Topbar|TopBar|Header|AppBar|Navbar|NavBar|TopNav)\.(tsx|jsx)$/.test(p)).map(rel),
    shellCandidates: srcFiles.filter(p => /[\\/](AppShell|Shell|Layout|App)\.(tsx|jsx)$/.test(p)).map(rel),
    slidePanelCandidates: srcFiles.filter(p => /[\\/](SlidePanel|Drawer|SidePanel|Sheet)\.(tsx|jsx)$/.test(p)).map(rel),
    iconRegistry: srcFiles.filter(p => /[\\/][\w-]*icons?\.(ts|tsx)$/i.test(p)).map(rel),
  }
  /* Existing feature inventories anywhere in the repo — UPDATE work keeps them where they already live. */
  facts.inventories = allFiles.filter(p => /user-guide.*inventory\.md$/i.test(p)).map(rel)

  return {
    app: rel(app.dir) || '.',
    name: app.pkg.name,
    guideDir: guideDir ? rel(guideDir) : null,
    mode,
    coreMissing: mode === 'NEW' || mode === 'MIGRATE' ? 'all' : coreMissing,
    guardsMissing: guideDir ? guardsMissing : 'all',
    legacyHelp: [...legacy, ...legacyDocs],
    guide,
    facts,
  }
})

console.log(JSON.stringify({ root, apps: reports }, null, 2))
/* One app → its mode. Several → the most work-demanding, and the skill handles each app by its own row. */
const RANK = ['UPDATE', 'REPAIR', 'MIGRATE', 'NEW']
const mode = reports.map(r => r.mode).sort((a, b) => RANK.indexOf(b) - RANK.indexOf(a))[0]
console.log(`MODE: ${mode}${reports.length > 1 ? ' (per-app modes above)' : ''}`)
