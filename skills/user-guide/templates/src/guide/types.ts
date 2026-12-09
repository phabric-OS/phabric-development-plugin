import type { GuidePageId } from './pageIds'
import type { DiagramId } from './diagrams/ids'
import type { GuideSectionId, GuideTopicId } from './sectionIds'

/* ============================================================================
   The User Guide's content model.

   Content is DATA, not JSX, for three reasons: search needs its text, the tests
   need to walk it (ids, pin references, the UI labels it quotes), and a writer
   adding a section should not have to think about markup.

   Text fields accept one small inline markup (see `inline.ts`):
     [[Label]]  an on-screen UI label, rendered as a chip — and checked against
                the source by the label-drift test, so a renamed button turns
                the docs red instead of stale
     ((4))      a reference to pin 4 of the section's `pins` diagram
     **bold**   emphasis
   ============================================================================ */

export type GuideBlock =
  | { kind: 'p'; text: string }
  | { kind: 'steps'; items: string[] }
  | { kind: 'diagram'; diagram: DiagramId; caption?: string }
  | { kind: 'note'; tone: 'tip' | 'warning' | 'info'; title?: string; text: string }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'terms'; items: { term: string; text: string }[] }

export interface GuideSection {
  id: GuideSectionId
  title: string
  /** The diagram whose pins `((n))` in this section — and its children — refer to. */
  pins?: DiagramId
  blocks: GuideBlock[]
  children?: GuideSection[]
}

export interface GuideTopic {
  id: GuideTopicId
  title: string
  summary: string
  /** `coming` renders a "Documentation coming" placeholder above its outline. */
  status: 'ready' | 'coming'
  sections: GuideSection[]
}

export interface GuidePage {
  id: GuidePageId
  title: string
  summary: string
  topics: GuideTopic[]
}
