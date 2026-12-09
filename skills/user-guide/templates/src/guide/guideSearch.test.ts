import { describe, expect, it } from 'vitest'
import { searchGuide } from './guideSearch'
import type { GuidePage } from './types'

const PAGES: GuidePage[] = [
  {
    id: 'home',
    title: 'Workbench',
    summary: '',
    topics: [
      {
        id: 'home.records',
        title: 'Vendor Workflows',
        summary: '',
        status: 'ready',
        sections: [
          {
            id: 'rec.overview',
            title: 'What this page is for',
            blocks: [{ kind: 'p', text: 'Click [[Edit]] ((2)) to change a workflow.' }],
          },
          {
            id: 'rec.toolbar',
            title: 'The workflow bar',
            blocks: [{ kind: 'table', head: ['State'], rows: [['Activate a draft']] }],
            children: [
              {
                id: 'rec.field-name',
                title: 'Counts',
                blocks: [{ kind: 'terms', items: [{ term: 'Overlapping', text: 'Edit nothing here.' }] }],
              },
            ],
          },
        ],
      },
    ],
  },
]

describe('searchGuide', () => {
  it('matches words in any order', () => {
    const a = searchGuide(PAGES, 'workflow edit').map(h => h.section)
    const b = searchGuide(PAGES, 'edit workflow').map(h => h.section)
    expect(a).toEqual(b)
    expect(a).toContain('rec.overview')
  })

  it('matches partial words, case-insensitively', () => {
    expect(searchGuide(PAGES, 'ACTIV').map(h => h.section)).toEqual(['rec.toolbar'])
  })

  it('needs every word to match', () => {
    expect(searchGuide(PAGES, 'edit zebra')).toEqual([])
  })

  it('strips markup from snippets', () => {
    const [hit] = searchGuide(PAGES, 'change')
    expect(hit.snippet).toContain('Click Edit')
    expect(hit.snippet).not.toMatch(/\[\[|\(\(/)
  })

  it('ranks title matches first, then document order', () => {
    expect(searchGuide(PAGES, 'workflow').map(h => h.section)).toEqual(['rec.toolbar', 'rec.overview'])
  })

  it('carries page, topic and a readable path', () => {
    const [hit] = searchGuide(PAGES, 'overlapping')
    expect(hit).toMatchObject({
      page: 'home',
      topic: 'home.records',
      section: 'rec.field-name',
      title: 'Counts',
      path: 'Workbench › Vendor Workflows',
    })
  })

  it('returns nothing for a blank query', () => {
    expect(searchGuide(PAGES, '   ')).toEqual([])
  })

  it('trims a long snippet around the first match', () => {
    const long: GuidePage[] = [
      {
        ...PAGES[0],
        topics: [
          {
            ...PAGES[0].topics[0],
            sections: [
              {
                id: 'rec.overview',
                title: 'Long',
                blocks: [{ kind: 'p', text: 'a '.repeat(200) + 'needle ' + 'b '.repeat(200) }],
              },
            ],
          },
        ],
      },
    ]
    const [hit] = searchGuide(long, 'needle')
    expect(hit.snippet).toContain('needle')
    expect(hit.snippet.startsWith('…')).toBe(true)
    expect(hit.snippet.endsWith('…')).toBe(true)
    expect(hit.snippet.length).toBeLessThanOrEqual(130)
  })
})
