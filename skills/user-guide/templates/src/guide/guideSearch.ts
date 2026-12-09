import type { GuidePageId } from './pageIds'
import { allSections } from './content'
import { plainText } from './inline'
import type { GuideSectionId, GuideTopicId } from './sectionIds'
import type { GuideBlock, GuidePage } from './types'

export interface GuideSearchHit {
  page: GuidePageId
  topic: GuideTopicId
  section: GuideSectionId
  title: string
  /** "Page › Topic", for the result line. */
  path: string
  snippet: string
}

const SNIPPET = 120
const LEAD = 40

function blockText(block: GuideBlock): string[] {
  switch (block.kind) {
    case 'p':
      return [block.text]
    case 'steps':
      return block.items
    case 'diagram':
      return block.caption ? [block.caption] : []
    case 'note':
      return [block.title ?? '', block.text]
    case 'table':
      return [...block.head, ...block.rows.flat()]
    case 'terms':
      return block.items.flatMap(i => [i.term, i.text])
  }
}

function snippetOf(body: string, words: string[]): string {
  const lower = body.toLowerCase()
  const at = Math.min(...words.map(w => lower.indexOf(w)).filter(i => i >= 0), Infinity)
  const start = at === Infinity ? 0 : Math.max(0, at - LEAD)
  const end = Math.min(body.length, start + SNIPPET)
  return (start > 0 ? '…' : '') + body.slice(start, end).trim() + (end < body.length ? '…' : '')
}

/**
 * Every section whose title or text holds every word of the query — any order, partial
 * words, ignoring case: the same rules the profile table's search box follows, so a
 * reader who learned one has learned the other. Title matches first, then reading order.
 */
export function searchGuide(pages: GuidePage[], query: string): GuideSearchHit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []

  const titled: GuideSearchHit[] = []
  const rest: GuideSearchHit[] = []
  for (const page of pages) {
    for (const topic of page.topics) {
      for (const section of allSections(topic)) {
        const body = section.blocks.flatMap(blockText).map(plainText).join(' ').replace(/\s+/g, ' ').trim()
        const haystack = (section.title + ' ' + body).toLowerCase()
        if (!words.every(w => haystack.includes(w))) continue
        const hit: GuideSearchHit = {
          page: page.id,
          topic: topic.id,
          section: section.id,
          title: section.title,
          path: `${page.title} › ${topic.title}`,
          snippet: snippetOf(body, words),
        }
        const title = section.title.toLowerCase()
        ;(words.every(w => title.includes(w)) ? titled : rest).push(hit)
      }
    }
  }
  return [...titled, ...rest]
}
