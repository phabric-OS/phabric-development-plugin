import { describe, expect, it } from 'vitest'
import { GUIDE, allSections, findSection } from './content'
import { GUIDE_SECTION_IDS, GUIDE_TOPIC_IDS } from './sectionIds'
import { DIAGRAMS } from './diagrams'
import type { DiagramId } from './diagrams/ids'
import type { GuideBlock, GuideSection } from './types'
import { parseInline } from './inline'

/* ============================================================================
   PROJECT CONFIGURATION — the only part of this file to edit per app.
   ============================================================================ */

/* The app's own source, raw. `../**` is `src/**` when this file sits in `src/guide/`. */
const APP_SOURCES = import.meta.glob('../**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>
/* The design system's component sources, where labels like "Close" or "Retry" live.
   Point this at the project's vendored @ds; an empty glob is allowed. */
const DS_SOURCES = import.meta.glob('../../../.claude/design-system/components/**/*.jsx', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

/** Page ids in the app's navigation order — must equal GUIDE's order. */
const PAGE_ORDER = ['home', 'settings']

/** Topics that are written (`ready`). Grows as each feature is documented. */
const READY_TOPICS = ['home.overview', 'home.records']

/** Minimum number of (?) placements in the app — guards a vacuous pass. Raise as you add them. */
const MIN_HELP_TIPS = 0

/**
 * Per view: [source files that render it, the section-id prefix its (?) must use, minimum (?) count].
 * One row per documented view; a view with a `ready` topic must have at least one (?).
 */
const VIEWS: [RegExp, string | RegExp, number?][] = [
  // [/\/surfaces\/records\/\w+\.tsx$/, 'rec.', 3],
]

/* ========================================================================== */

const topics = GUIDE.flatMap(p => p.topics)
const sections = topics.flatMap(allSections)

/** Every string a block carries, markup intact. */
function blockStrings(b: GuideBlock): string[] {
  switch (b.kind) {
    case 'p':
      return [b.text]
    case 'steps':
      return b.items
    case 'diagram':
      return b.caption ? [b.caption] : []
    case 'note':
      return [b.title ?? '', b.text]
    case 'table':
      return [...b.head, ...b.rows.flat()]
    case 'terms':
      return b.items.flatMap(i => [i.term, i.text])
  }
}

describe('guide content — structure', () => {
  it('lists the pages in navigation order', () => {
    expect(GUIDE.map(p => p.id)).toEqual(PAGE_ORDER)
  })

  it('places every topic id exactly once', () => {
    const ids = topics.map(t => t.id)
    expect([...ids].sort()).toEqual([...GUIDE_TOPIC_IDS].sort())
  })

  it('places every section id exactly once', () => {
    const ids = sections.map(s => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect([...ids].sort()).toEqual([...GUIDE_SECTION_IDS].sort())
  })

  it('marks exactly the written topics ready', () => {
    expect(topics.filter(t => t.status === 'ready').map(t => t.id)).toEqual(READY_TOPICS)
  })

  it('numbers every diagram\'s pins 1..N without gaps', () => {
    for (const { spec } of Object.values(DIAGRAMS)) {
      expect(spec.pins.map(p => p.n), spec.id).toEqual(spec.pins.map((_, i) => i + 1))
    }
  })

  it('points every pin target at a real section', () => {
    for (const { spec } of Object.values(DIAGRAMS)) {
      for (const pin of spec.pins) {
        if (pin.target) expect(findSection(pin.target), `${spec.id} pin ${pin.n}`).not.toBeNull()
      }
    }
  })

  it('resolves every ((n)) to a pin of its section\'s diagram', () => {
    const problems: string[] = []
    const walk = (list: GuideSection[], inherited: DiagramId | undefined) => {
      for (const s of list) {
        const pins = s.pins ?? inherited
        for (const text of s.blocks.flatMap(blockStrings)) {
          for (const m of text.matchAll(/\(\((\d+)\)\)/g)) {
            const n = Number(m[1])
            if (!pins) problems.push(`${s.id}: ((${n})) with no pins diagram`)
            else if (!DIAGRAMS[pins].spec.pins.some(p => p.n === n)) problems.push(`${s.id}: ((${n})) not on ${pins}`)
          }
        }
        if (s.children) walk(s.children, pins)
      }
    }
    for (const t of topics) walk(t.sections, undefined)
    expect(problems).toEqual([])
  })

  it('draws every diagram a block names', () => {
    for (const s of sections) {
      for (const b of s.blocks) if (b.kind === 'diagram') expect(DIAGRAMS[b.diagram], s.id).toBeDefined()
    }
  })

  it('gives every (?) in the app a section that exists', () => {
    const used: string[] = []
    for (const [path, text] of Object.entries(APP_SOURCES)) {
      /* Vite keys this folder's own files as `./x`, the rest as `../x`. */
      if (path.startsWith('./') || path.includes('/guide/') || /\.test\.tsx?$/.test(path)) continue
      for (const m of text.matchAll(/<HelpTip\s+section="([^"]+)"|\bhelp="([^"]+)"/g)) used.push(m[1] ?? m[2])
    }
    /* Guards a vacuous pass if the glob or the pattern ever stops matching. */
    expect(used.length).toBeGreaterThanOrEqual(MIN_HELP_TIPS)
    const known = new Set<string>(GUIDE_SECTION_IDS)
    expect(used.filter(id => !known.has(id))).toEqual([])
  })

  it('puts (?) on every documented view, pointing into its own topic', () => {
    for (const [file, prefix, min = 3] of VIEWS) {
      const ids = Object.entries(APP_SOURCES)
        .filter(([p]) => file.test(p))
        .flatMap(([, text]) => [...text.matchAll(/<HelpTip\s+section="([^"]+)"|\bhelp="([^"]+)"/g)].map(m => m[1] ?? m[2]))
      expect(ids.length, String(prefix)).toBeGreaterThanOrEqual(min)
      const owns = (id: string) => (typeof prefix === 'string' ? id.startsWith(prefix) : prefix.test(id))
      expect(ids.filter(id => !owns(id)), String(prefix)).toEqual([])
    }
  })

  /**
   * LABEL DRIFT. Every [[Label]] a ready topic quotes must exist somewhere in the app or
   * the design system it renders — so renaming a button turns the guide red instead of
   * quietly stale. Labels live as JSX text, ternary branches, templates and CSS-uppercased
   * words, so this matches on normalised source text rather than string literals: case
   * folded, whitespace collapsed, comments stripped (they still name retired labels), and
   * `{n}` in a label standing for whatever the source interpolates there. Short labels —
   * Edit, Apply — only prove existence. That is accepted.
   */
  it('quotes only UI labels that exist in the app', () => {
    const strip = (t: string) =>
      t
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/(^|[^:])\/\/.*$/gm, '$1')
        .replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ')
        .toLowerCase()
    const corpus = [
      ...Object.entries(APP_SOURCES)
        .filter(([p]) => !p.startsWith('./') && !p.includes('/guide/') && !/\.test\.tsx?$/.test(p))
        .map(([, t]) => t),
      ...Object.values(DS_SOURCES),
    ]
      .map(strip)
      .join('\n')

    const labels = new Set<string>()
    for (const t of topics.filter(t => t.status === 'ready')) {
      for (const s of allSections(t)) {
        for (const text of s.blocks.flatMap(blockStrings)) {
          for (const tok of parseInline(text)) if (tok.t === 'ui') labels.add(tok.v)
        }
      }
    }
    expect(labels.size).toBeGreaterThan(0)

    const missing = [...labels].filter(label => {
      const pattern = label
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .split('{n}')
        .map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('.{0,40}?')
      return !new RegExp(pattern).test(corpus)
    })
    expect(missing).toEqual([])
  })

  it('finds a section with the page and topic that own it', () => {
    const hit = findSection(GUIDE_SECTION_IDS[GUIDE_SECTION_IDS.length - 1])
    expect(hit).not.toBeNull()
    expect(hit!.page.topics).toContain(hit!.topic)
    expect(allSections(hit!.topic)).toContain(hit!.section)
  })
})
