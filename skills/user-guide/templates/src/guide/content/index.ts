import type { DiagramId } from '../diagrams/ids'
import type { GuideSectionId } from '../sectionIds'
import type { GuidePage, GuideSection, GuideTopic } from '../types'

import { home } from './home'
import { settings } from './settings'

/** Every page's documentation, in the app's navigation order. */
export const GUIDE: GuidePage[] = [home, settings]

/** A topic's sections depth-first, in reading order. */
export function allSections(topic: GuideTopic): GuideSection[] {
  const out: GuideSection[] = []
  const walk = (list: GuideSection[]) => {
    for (const s of list) {
      out.push(s)
      if (s.children) walk(s.children)
    }
  }
  walk(topic.sections)
  return out
}

export interface SectionHit {
  page: GuidePage
  topic: GuideTopic
  section: GuideSection
  /** The diagram `((n))` in this section refers to: its own `pins`, else its nearest ancestor's. */
  pins?: DiagramId
}

export function findSection(id: GuideSectionId): SectionHit | null {
  for (const page of GUIDE) {
    for (const topic of page.topics) {
      const hit = search(topic.sections, id, undefined)
      if (hit) return { page, topic, ...hit }
    }
  }
  return null
}

function search(
  list: GuideSection[],
  id: GuideSectionId,
  inherited: DiagramId | undefined,
): { section: GuideSection; pins?: DiagramId } | null {
  for (const s of list) {
    const pins = s.pins ?? inherited
    if (s.id === id) return { section: s, pins }
    if (s.children) {
      const hit = search(s.children, id, pins)
      if (hit) return hit
    }
  }
  return null
}

export function findPage(id: GuidePage['id']): GuidePage {
  return GUIDE.find(p => p.id === id) ?? GUIDE[0]
}
